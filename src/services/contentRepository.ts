// src/services/contentRepository.ts
// Lapisan Abstraksi Data (Repository Pattern)
// Mendukung Supabase Cloud Database secara Multi-Perangkat (Live Sync) dengan fallback otomatis ke LocalStorage

import {
  News,
  Agenda,
  Publication,
  Photo,
  Video,
  ProfileContact,
  ListOptions,
  SiteSettings,
  ServiceItem,
  ProfileDetail,
} from '../types/content';
import {
  mockNews,
  mockAgenda,
  mockPublications,
  mockPhotos,
  mockVideos,
  mockProfile,
} from '../data/mockData';
import { defaultSiteSettings } from '../data/defaultSiteSettings';
import { defaultServices } from '../data/defaultServices';
import { defaultProfileDetail } from '../data/defaultProfileDetail';
import { normalizeThemeSettings } from '../utils/theme';
import { compressImageToBlob, processImageFile, processMediaFile } from '../utils/fileUpload';
import { supabase } from './supabaseClient';

export interface ContentRepository {
  listNews(opts?: ListOptions): Promise<News[]>;
  getNewsBySlug(slug: string): Promise<News | null>;
  listAgenda(opts?: ListOptions & { upcomingOnly?: boolean }): Promise<Agenda[]>;
  getAgendaById(id: string): Promise<Agenda | null>;
  listPublications(opts?: ListOptions): Promise<Publication[]>;
  getPublicationBySlug(slug: string): Promise<Publication | null>;
  listPhotos(opts?: ListOptions): Promise<Photo[]>;
  listVideos(opts?: ListOptions): Promise<Video[]>;
  getProfile(): Promise<ProfileContact>;
  getSiteSettings(): Promise<SiteSettings>;
  getProfileSync(): ProfileContact;
  getSiteSettingsSync(): SiteSettings;
  getServices(): Promise<ServiceItem[]>;
  updateServices(services: ServiceItem[]): Promise<ServiceItem[]>;
  getProfileDetail(): Promise<ProfileDetail>;
  updateProfileDetail(detail: Partial<ProfileDetail>): Promise<ProfileDetail>;

  // CRUD Berita
  createNews(item: Omit<News, 'id' | 'slug'>): Promise<News>;
  updateNews(id: string, item: Partial<News>): Promise<News | null>;
  deleteNews(id: string): Promise<boolean>;

  // CRUD Agenda
  createAgenda(item: Omit<Agenda, 'id'>): Promise<Agenda>;
  updateAgenda(id: string, item: Partial<Agenda>): Promise<Agenda | null>;
  deleteAgenda(id: string): Promise<boolean>;

  // CRUD Publikasi
  createPublication(item: Omit<Publication, 'id' | 'slug'>): Promise<Publication>;
  updatePublication(id: string, item: Partial<Publication>): Promise<Publication | null>;
  deletePublication(id: string): Promise<boolean>;

  // CRUD Galeri Foto
  createPhoto(item: Omit<Photo, 'id'>): Promise<Photo>;
  createPhotosBatch(items: Omit<Photo, 'id'>[]): Promise<Photo[]>;
  updatePhoto(id: string, item: Partial<Photo>): Promise<Photo | null>;
  deletePhoto(id: string): Promise<boolean>;
  deletePhotosByFolder(folderName: string): Promise<boolean>;

  // CRUD Galeri Video
  createVideo(item: Omit<Video, 'id'>): Promise<Video>;
  deleteVideo(id: string): Promise<boolean>;

  // Pengaturan & Kustomisasi
  updateProfile(profile: Partial<ProfileContact>): Promise<ProfileContact>;
  updateSiteSettings(settings: Partial<SiteSettings>): Promise<SiteSettings>;
  resetToSampleData(): Promise<void>;
}

const STORAGE_KEYS = {
  NEWS: 'p2tp_cms_news',
  AGENDA: 'p2tp_cms_agenda',
  PUBLICATIONS: 'p2tp_cms_publications',
  PHOTOS: 'p2tp_cms_photos',
  VIDEOS: 'p2tp_cms_videos',
  PROFILE: 'p2tp_cms_profile',
  SITE_SETTINGS: 'p2tp_cms_site_settings',
};

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatSupabaseWriteError(
  error: { code?: string; message?: string } | null | undefined,
  actionLabel: string
): Error {
  const msg = error?.message || 'Terjadi kesalahan pada server database.';
  if (error?.code === '42501' || /row-level security|permission denied/i.test(msg)) {
    return new Error(
      `Izin untuk ${actionLabel} ditolak oleh kebijakan keamanan Supabase (RLS). Pastikan akun login Anda sudah terdaftar di tabel public.admin_users dan sesi login masih aktif.`
    );
  }
  if (/payload too large|request entity too large|413|value too long|statement timeout/i.test(msg)) {
    return new Error(
      `Ukuran berkas dokumen terlalu besar untuk disimpan langsung ke database. Kompres file hingga <= 2 MB atau simpan file di cloud/Google Drive lalu tempel tautan HTTPS-nya.`
    );
  }
  return new Error(`Gagal ${actionLabel}: ${msg}`);
}

export async function uploadPublicationFile(file: File): Promise<{
  url: string;
  size: string;
  fileType: string;
  storageUsed: boolean;
}> {
  const extMatch = file.name.toLowerCase().match(/\.([a-z0-9]+)$/);
  const ext = extMatch ? extMatch[1] : 'pdf';
  const fileType = ext === 'docx' ? 'DOCX' : ext === 'doc' ? 'DOC' : 'PDF';
  const canonicalMime =
    ext === 'docx'
      ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      : ext === 'doc'
        ? 'application/msword'
        : 'application/pdf';
  const sizeKB = Math.max(1, Math.round(file.size / 1024));
  const size = sizeKB >= 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`;

  let storageFailureReason = '';

  // 1. Coba unggah ke bucket Supabase Storage 'publications' jika tersedia
  if (supabase) {
    try {
      const safeName = generateSlug(file.name.replace(/\.[^/.]+$/, '')) || 'dokumen-sop';
      const storagePath = `sop/${Date.now()}-${safeName}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('publications')
        .upload(storagePath, file, {
          upsert: false,
          contentType: file.type || canonicalMime,
        });

      if (!uploadError) {
        const { data: pubUrlData } = supabase.storage
          .from('publications')
          .getPublicUrl(storagePath);
        if (pubUrlData?.publicUrl) {
          return {
            url: pubUrlData.publicUrl,
            size,
            fileType,
            storageUsed: true,
          };
        }
      } else {
        storageFailureReason = uploadError.message;
      }
    } catch (err) {
      storageFailureReason = err instanceof Error ? err.message : String(err);
    }
  }

  // 2. Fallback aman ke inline data URL (hingga 15 MB jika tersambung Supabase, 3 MB jika mode offline LocalStorage)
  const MAX_INLINE_BYTES = supabase ? 15 * 1024 * 1024 : 3 * 1024 * 1024;
  if (file.size > MAX_INLINE_BYTES) {
    const maxLabel = supabase ? '15 MB' : '3 MB';
    const detail = storageFailureReason ? ` (Storage: ${storageFailureReason})` : '';
    throw new Error(
      `Ukuran berkas (${size}) melebihi batas unggah langsung ${maxLabel}${detail}. Silakan kompres PDF menjadi <= ${maxLabel}, atau unggah ke Google Drive lalu tempel tautan HTTPS-nya.`
    );
  }

  const media = await processMediaFile(file);
  const normalizedDataUrl = media.dataUrl.replace(
    /^data:[^;]*;base64,/i,
    `data:${canonicalMime};base64,`
  );
  return {
    url: normalizedDataUrl,
    size: media.size,
    fileType,
    storageUsed: false,
  };
}

export async function uploadGalleryImageFile(file: File, folderName?: string): Promise<string> {
  if (supabase) {
    try {
      const blob = await compressImageToBlob(file, 1400, 0.82);
      const folderSlug = folderName ? generateSlug(folderName) || 'umum' : 'umum';
      const fileSlug = generateSlug(file.name.replace(/\.[^/.]+$/, '')) || 'foto';
      const storagePath = `${folderSlug}/${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${fileSlug}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from('gallery')
        .upload(storagePath, blob, {
          upsert: false,
          contentType: 'image/jpeg',
        });

      if (!uploadError) {
        const { data: pubData } = supabase.storage.from('gallery').getPublicUrl(storagePath);
        if (pubData?.publicUrl) {
          return pubData.publicUrl;
        }
      }
    } catch {
      // fallback ke inline terkompresi di bawah
    }
  }

  return processImageFile(file, 1200, 0.8);
}

export async function uploadVideoFile(file: File): Promise<{ url: string; size: string }> {
  const extMatch = file.name.toLowerCase().match(/\.([a-z0-9]+)$/);
  const ext = extMatch ? extMatch[1] : 'mp4';
  const allowedExts = new Set(['mp4', 'mov', 'webm', 'ogg']);
  if (!allowedExts.has(ext) && !file.type.startsWith('video/')) {
    throw new Error('Format video tidak didukung. Gunakan file .MP4, .MOV, .WEBM, atau .OGG.');
  }

  const canonicalMime =
    ext === 'mov'
      ? 'video/quicktime'
      : ext === 'webm'
        ? 'video/webm'
        : ext === 'ogg'
          ? 'video/ogg'
          : 'video/mp4';

  const sizeKB = Math.max(1, Math.round(file.size / 1024));
  const size = sizeKB >= 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`;

  const MAX_STORAGE_BYTES = 50 * 1024 * 1024;
  if (file.size > MAX_STORAGE_BYTES) {
    throw new Error(`Ukuran video (${size}) melebihi batas unggah 50 MB. Kompres video terlebih dahulu atau gunakan tautan YouTube.`);
  }

  let storageFailureReason = '';
  if (supabase) {
    const safeName = generateSlug(file.name.replace(/\.[^/.]+$/, '')) || 'video-edukasi';
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${safeName}.${ext}`;

    for (const [bucket, path] of [
      ['videos', fileName],
      ['gallery', `videos/${fileName}`],
    ] as const) {
      try {
        const { error: uploadError } = await supabase.storage
          .from(bucket)
          .upload(path, file, {
            upsert: false,
            contentType: file.type || canonicalMime,
          });
        if (!uploadError) {
          const { data: pubData } = supabase.storage.from(bucket).getPublicUrl(path);
          if (pubData?.publicUrl) {
            return { url: pubData.publicUrl, size };
          }
        } else {
          storageFailureReason = uploadError.message;
        }
      } catch (err) {
        storageFailureReason = err instanceof Error ? err.message : String(err);
      }
    }
  }

  const MAX_INLINE_VIDEO_BYTES = 8 * 1024 * 1024;
  if (file.size > MAX_INLINE_VIDEO_BYTES) {
    const detail = storageFailureReason ? ` (Storage: ${storageFailureReason})` : '';
    throw new Error(
      `Ukuran video (${size}) melebihi batas simpan inline 8 MB${detail}. Pastikan sesi login admin aktif atau gunakan tautan YouTube.`
    );
  }

  const media = await processMediaFile(file);
  const normalizedDataUrl = media.dataUrl.replace(
    /^data:[^;]*;base64,/i,
    `data:${canonicalMime};base64,`
  );
  return { url: normalizedDataUrl, size: media.size };
}

// --------------------------------------------------------------------------
// 1. IMPLEMENTASI LOCAL STORAGE (Fallback & Offline Standalone)
// --------------------------------------------------------------------------
export class LocalStorageContentRepository implements ContentRepository {
  private getStorage<T>(key: string, defaultData: T): T {
    try {
      const stored = localStorage.getItem(key);
      if (stored) return JSON.parse(stored);
    } catch {
      // ignore
    }
    return defaultData;
  }

  private setStorage<T>(key: string, data: T, throwOnError = false): void {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (err) {
      if (throwOnError) {
        throw new Error(
          'Penyimpanan lokal browser penuh (batas ~5 MB). Gunakan file <= 3 MB atau tautan URL HTTPS.'
        );
      }
      void err;
    }
  }

  async listNews(opts?: ListOptions): Promise<News[]> {
    let result = this.getStorage<News[]>(STORAGE_KEYS.NEWS, mockNews);
    if (opts?.category) {
      result = result.filter((n) => n.category.toLowerCase() === opts.category?.toLowerCase());
    }
    if (opts?.query) {
      const q = opts.query.toLowerCase();
      result = result.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.excerpt.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q)
      );
    }
    result.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
    if (opts?.offset !== undefined) result = result.slice(opts.offset);
    if (opts?.limit !== undefined) result = result.slice(0, opts.limit);
    return result;
  }

  async getNewsBySlug(slug: string): Promise<News | null> {
    const list = this.getStorage<News[]>(STORAGE_KEYS.NEWS, mockNews);
    return list.find((n) => n.slug === slug) || null;
  }

  async createNews(item: Omit<News, 'id' | 'slug'>): Promise<News> {
    const list = this.getStorage<News[]>(STORAGE_KEYS.NEWS, mockNews);
    const id = `news-${Date.now()}`;
    const slug = `${generateSlug(item.title)}-${Date.now().toString().slice(-4)}`;
    const newItem: News = { ...item, id, slug, status: item.status || 'published' };
    list.unshift(newItem);
    this.setStorage(STORAGE_KEYS.NEWS, list);
    return newItem;
  }

  async updateNews(id: string, item: Partial<News>): Promise<News | null> {
    const list = this.getStorage<News[]>(STORAGE_KEYS.NEWS, mockNews);
    const idx = list.findIndex((n) => n.id === id);
    if (idx === -1) return null;
    const updated = { ...list[idx], ...item };
    if (item.title && item.title !== list[idx].title) {
      updated.slug = `${generateSlug(item.title)}-${id.slice(-4)}`;
    }
    list[idx] = updated;
    this.setStorage(STORAGE_KEYS.NEWS, list);
    return updated;
  }

  async deleteNews(id: string): Promise<boolean> {
    let list = this.getStorage<News[]>(STORAGE_KEYS.NEWS, mockNews);
    const initialLen = list.length;
    list = list.filter((n) => n.id !== id);
    this.setStorage(STORAGE_KEYS.NEWS, list);
    return list.length < initialLen;
  }

  async listAgenda(opts?: ListOptions & { upcomingOnly?: boolean }): Promise<Agenda[]> {
    let result = this.getStorage<Agenda[]>(STORAGE_KEYS.AGENDA, mockAgenda);
    if (opts?.upcomingOnly) {
      result = result.filter((a) => a.status === 'akan-datang');
    }
    result.sort((a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime());
    if (opts?.limit !== undefined) result = result.slice(0, opts.limit);
    return result;
  }

  async getAgendaById(id: string): Promise<Agenda | null> {
    const list = this.getStorage<Agenda[]>(STORAGE_KEYS.AGENDA, mockAgenda);
    return list.find((a) => a.id === id) || null;
  }

  async createAgenda(item: Omit<Agenda, 'id'>): Promise<Agenda> {
    const list = this.getStorage<Agenda[]>(STORAGE_KEYS.AGENDA, mockAgenda);
    const id = `agenda-${Date.now()}`;
    const newItem: Agenda = { ...item, id };
    list.push(newItem);
    this.setStorage(STORAGE_KEYS.AGENDA, list);
    return newItem;
  }

  async updateAgenda(id: string, item: Partial<Agenda>): Promise<Agenda | null> {
    const list = this.getStorage<Agenda[]>(STORAGE_KEYS.AGENDA, mockAgenda);
    const idx = list.findIndex((a) => a.id === id);
    if (idx === -1) return null;
    list[idx] = { ...list[idx], ...item };
    this.setStorage(STORAGE_KEYS.AGENDA, list);
    return list[idx];
  }

  async deleteAgenda(id: string): Promise<boolean> {
    let list = this.getStorage<Agenda[]>(STORAGE_KEYS.AGENDA, mockAgenda);
    const initialLen = list.length;
    list = list.filter((a) => a.id !== id);
    this.setStorage(STORAGE_KEYS.AGENDA, list);
    return list.length < initialLen;
  }

  async listPublications(opts?: ListOptions): Promise<Publication[]> {
    let result = this.getStorage<Publication[]>(STORAGE_KEYS.PUBLICATIONS, mockPublications);
    if (opts?.category) {
      result = result.filter((p) => p.category.toLowerCase() === opts.category?.toLowerCase());
    }
    if (opts?.query) {
      const q = opts.query.toLowerCase();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }
    result.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
    if (opts?.limit !== undefined) result = result.slice(0, opts.limit);
    return result;
  }

  async getPublicationBySlug(slug: string): Promise<Publication | null> {
    const list = this.getStorage<Publication[]>(STORAGE_KEYS.PUBLICATIONS, mockPublications);
    return list.find((p) => p.slug === slug) || null;
  }

  async createPublication(item: Omit<Publication, 'id' | 'slug'>): Promise<Publication> {
    const list = this.getStorage<Publication[]>(STORAGE_KEYS.PUBLICATIONS, mockPublications);
    const id = `pub-${Date.now()}`;
    const baseSlug = generateSlug(item.title) || 'dokumen-sop';
    const slug = `${baseSlug}-${Date.now().toString(36)}`;
    const newItem: Publication = { ...item, id, slug, status: item.status || 'published' };
    list.unshift(newItem);
    this.setStorage(STORAGE_KEYS.PUBLICATIONS, list, true);
    return newItem;
  }

  async updatePublication(id: string, item: Partial<Publication>): Promise<Publication | null> {
    const list = this.getStorage<Publication[]>(STORAGE_KEYS.PUBLICATIONS, mockPublications);
    const idx = list.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    const updated = { ...list[idx], ...item };
    if (item.title && item.title !== list[idx].title) {
      const baseSlug = generateSlug(item.title) || 'dokumen-sop';
      updated.slug = `${baseSlug}-${id.slice(-4)}`;
    }
    list[idx] = updated;
    this.setStorage(STORAGE_KEYS.PUBLICATIONS, list, true);
    return updated;
  }

  async deletePublication(id: string): Promise<boolean> {
    let list = this.getStorage<Publication[]>(STORAGE_KEYS.PUBLICATIONS, mockPublications);
    const initialLen = list.length;
    list = list.filter((p) => p.id !== id);
    this.setStorage(STORAGE_KEYS.PUBLICATIONS, list);
    return list.length < initialLen;
  }

  async listPhotos(opts?: ListOptions): Promise<Photo[]> {
    let result = this.getStorage<Photo[]>(STORAGE_KEYS.PHOTOS, mockPhotos);
    if (opts?.category) {
      result = result.filter((p) => p.category.toLowerCase() === opts.category?.toLowerCase());
    }
    if (opts?.limit !== undefined) result = result.slice(0, opts.limit);
    return result;
  }

  async createPhoto(item: Omit<Photo, 'id'>): Promise<Photo> {
    const list = this.getStorage<Photo[]>(STORAGE_KEYS.PHOTOS, mockPhotos);
    const id = `photo-${Date.now()}`;
    const newItem: Photo = { ...item, id };
    list.unshift(newItem);
    this.setStorage(STORAGE_KEYS.PHOTOS, list, true);
    return newItem;
  }

  async createPhotosBatch(items: Omit<Photo, 'id'>[]): Promise<Photo[]> {
    const list = this.getStorage<Photo[]>(STORAGE_KEYS.PHOTOS, mockPhotos);
    const now = Date.now();
    const created = items.map((item, idx) => ({
      ...item,
      id: `photo-${now}-${idx}`,
    }));
    this.setStorage(STORAGE_KEYS.PHOTOS, [...created, ...list], true);
    return created;
  }

  async updatePhoto(id: string, item: Partial<Photo>): Promise<Photo | null> {
    const list = this.getStorage<Photo[]>(STORAGE_KEYS.PHOTOS, mockPhotos);
    const idx = list.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    list[idx] = { ...list[idx], ...item };
    this.setStorage(STORAGE_KEYS.PHOTOS, list, true);
    return list[idx];
  }

  async deletePhoto(id: string): Promise<boolean> {
    let list = this.getStorage<Photo[]>(STORAGE_KEYS.PHOTOS, mockPhotos);
    const initialLen = list.length;
    list = list.filter((p) => p.id !== id);
    this.setStorage(STORAGE_KEYS.PHOTOS, list);
    return list.length < initialLen;
  }

  async deletePhotosByFolder(folderName: string): Promise<boolean> {
    let list = this.getStorage<Photo[]>(STORAGE_KEYS.PHOTOS, mockPhotos);
    const initialLen = list.length;
    list = list.filter((p) => (p.folderName || '') !== folderName);
    this.setStorage(STORAGE_KEYS.PHOTOS, list);
    return list.length < initialLen;
  }

  async listVideos(opts?: ListOptions): Promise<Video[]> {
    let result = this.getStorage<Video[]>(STORAGE_KEYS.VIDEOS, mockVideos);
    if (opts?.category) {
      result = result.filter((v) => v.category.toLowerCase() === opts.category?.toLowerCase());
    }
    if (opts?.limit !== undefined) result = result.slice(0, opts.limit);
    return result;
  }

  async createVideo(item: Omit<Video, 'id'>): Promise<Video> {
    const list = this.getStorage<Video[]>(STORAGE_KEYS.VIDEOS, mockVideos);
    const id = `video-${Date.now()}`;
    const newItem: Video = { ...item, id };
    list.unshift(newItem);
    this.setStorage(STORAGE_KEYS.VIDEOS, list);
    return newItem;
  }

  async deleteVideo(id: string): Promise<boolean> {
    let list = this.getStorage<Video[]>(STORAGE_KEYS.VIDEOS, mockVideos);
    const initialLen = list.length;
    list = list.filter((v) => v.id !== id);
    this.setStorage(STORAGE_KEYS.VIDEOS, list);
    return list.length < initialLen;
  }

  getProfileSync(): ProfileContact {
    const profile = this.getStorage<ProfileContact>(STORAGE_KEYS.PROFILE, mockProfile);
    const settings = this.getSiteSettingsSync();
    return {
      ...profile,
      siteSettings: settings,
      profileDetail: profile.profileDetail || defaultProfileDetail,
      services: profile.services && profile.services.length > 0 ? profile.services : defaultServices,
    };
  }

  getSiteSettingsSync(): SiteSettings {
    const stored = this.getStorage<Partial<SiteSettings>>(STORAGE_KEYS.SITE_SETTINGS, defaultSiteSettings);
    return {
      ...defaultSiteSettings,
      ...stored,
      theme: normalizeThemeSettings(stored.theme),
    };
  }

  async getProfile(): Promise<ProfileContact> {
    return this.getProfileSync();
  }

  async getServices(): Promise<ServiceItem[]> {
    const profile = await this.getProfile();
    return profile.services && profile.services.length > 0 ? profile.services : defaultServices;
  }

  async updateServices(services: ServiceItem[]): Promise<ServiceItem[]> {
    await this.updateProfile({ services });
    return services;
  }

  async getProfileDetail(): Promise<ProfileDetail> {
    const profile = await this.getProfile();
    return profile.profileDetail || defaultProfileDetail;
  }

  async updateProfileDetail(detail: Partial<ProfileDetail>): Promise<ProfileDetail> {
    const current = await this.getProfileDetail();
    const updated: ProfileDetail = { ...current, ...detail };
    await this.updateProfile({ profileDetail: updated });
    return updated;
  }

  async updateProfile(profile: Partial<ProfileContact>): Promise<ProfileContact> {
    const current = await this.getProfile();
    const updated: ProfileContact = {
      ...current,
      ...profile,
      siteSettings: profile.siteSettings || current.siteSettings || defaultSiteSettings,
      profileDetail: profile.profileDetail || current.profileDetail || defaultProfileDetail,
      services: profile.services || current.services || defaultServices,
    };
    this.setStorage(STORAGE_KEYS.PROFILE, updated);
    if (profile.siteSettings) {
      this.setStorage(STORAGE_KEYS.SITE_SETTINGS, profile.siteSettings);
    }
    return updated;
  }

  async getSiteSettings(): Promise<SiteSettings> {
    return this.getSiteSettingsSync();
  }

  async updateSiteSettings(settings: Partial<SiteSettings>): Promise<SiteSettings> {
    const current = await this.getSiteSettings();
    const updated: SiteSettings = {
      theme: normalizeThemeSettings({ ...current.theme, ...(settings.theme || {}) }),
      header: { ...current.header, ...(settings.header || {}) },
      navbar: { ...current.navbar, ...(settings.navbar || {}) },
      hero: { ...current.hero, ...(settings.hero || {}) },
      welcome: { ...current.welcome, ...(settings.welcome || {}) },
      sidebar: { ...current.sidebar, ...(settings.sidebar || {}) },
      agendaPubSection: { ...current.agendaPubSection, ...(settings.agendaPubSection || {}) },
      gallerySection: { ...current.gallerySection, ...(settings.gallerySection || {}) },
      videoSection: { ...current.videoSection, ...(settings.videoSection || {}) },
      footer: { ...current.footer, ...(settings.footer || {}) },
    };
    this.setStorage(STORAGE_KEYS.SITE_SETTINGS, updated);
    return updated;
  }

  async resetToSampleData(): Promise<void> {
    this.setStorage(STORAGE_KEYS.NEWS, mockNews);
    this.setStorage(STORAGE_KEYS.AGENDA, mockAgenda);
    this.setStorage(STORAGE_KEYS.PUBLICATIONS, mockPublications);
    this.setStorage(STORAGE_KEYS.PHOTOS, mockPhotos);
    this.setStorage(STORAGE_KEYS.VIDEOS, mockVideos);
    this.setStorage(STORAGE_KEYS.PROFILE, mockProfile);
    this.setStorage(STORAGE_KEYS.SITE_SETTINGS, defaultSiteSettings);
  }
}

// --------------------------------------------------------------------------
// 2. IMPLEMENTASI SUPABASE (Cloud Database Multi-Perangkat Terpusat)
// --------------------------------------------------------------------------
export class SupabaseContentRepository implements ContentRepository {
  private fallback = new LocalStorageContentRepository();

  async listNews(opts?: ListOptions): Promise<News[]> {
    if (!supabase) return this.fallback.listNews(opts);
    try {
      let query = supabase.from('news').select('*').order('published_at', { ascending: false });
      if (opts?.category) query = query.eq('category', opts.category);
      if (!opts?.query && opts?.offset === undefined && opts?.limit !== undefined) {
        query = query.limit(opts.limit);
      }

      const { data, error } = await query;
      if (error || !data) return this.fallback.listNews(opts);

      let items: News[] = data.map((d) => ({
        id: d.id,
        title: d.title,
        slug: d.slug,
        excerpt: d.excerpt,
        content: d.content,
        category: d.category,
        coverImage: d.cover_image,
        publishedAt: d.published_at,
        author: d.author,
        status: d.status,
      }));

      if (opts?.query) {
        const q = opts.query.trim().toLowerCase();
        if (q) {
          items = items.filter(
            (n) =>
              n.title.toLowerCase().includes(q) ||
              n.excerpt.toLowerCase().includes(q) ||
              n.content.toLowerCase().includes(q) ||
              n.category.toLowerCase().includes(q)
          );
        }
      }

      if (opts?.offset !== undefined) items = items.slice(opts.offset);
      if (opts?.limit !== undefined) items = items.slice(0, opts.limit);
      return items;
    } catch {
      return this.fallback.listNews(opts);
    }
  }

  async getNewsBySlug(slug: string): Promise<News | null> {
    if (!supabase) return this.fallback.getNewsBySlug(slug);
    try {
      const { data, error } = await supabase.from('news').select('*').eq('slug', slug).single();
      if (error || !data) return this.fallback.getNewsBySlug(slug);

      return {
        id: data.id,
        title: data.title,
        slug: data.slug,
        excerpt: data.excerpt,
        content: data.content,
        category: data.category,
        coverImage: data.cover_image,
        publishedAt: data.published_at,
        author: data.author,
        status: data.status,
      };
    } catch {
      return this.fallback.getNewsBySlug(slug);
    }
  }

  async createNews(item: Omit<News, 'id' | 'slug'>): Promise<News> {
    if (!supabase) return this.fallback.createNews(item);
    try {
      const slug = `${generateSlug(item.title)}-${Date.now().toString().slice(-4)}`;
      const { data, error } = await supabase
        .from('news')
        .insert([
          {
            title: item.title,
            slug,
            excerpt: item.excerpt,
            content: item.content,
            category: item.category,
            cover_image: item.coverImage,
            author: item.author,
            published_at: item.publishedAt,
            status: item.status || 'published',
          },
        ])
        .select()
        .single();

      if (error || !data) return this.fallback.createNews(item);

      return {
        id: data.id,
        title: data.title,
        slug: data.slug,
        excerpt: data.excerpt,
        content: data.content,
        category: data.category,
        coverImage: data.cover_image,
        publishedAt: data.published_at,
        author: data.author,
        status: data.status,
      };
    } catch {
      return this.fallback.createNews(item);
    }
  }

  async updateNews(id: string, item: Partial<News>): Promise<News | null> {
    if (!supabase) return this.fallback.updateNews(id, item);
    try {
      const updatePayload: Record<string, unknown> = {};
      if (item.title !== undefined) {
        updatePayload.title = item.title;
        updatePayload.slug = `${generateSlug(item.title)}-${id.slice(-4)}`;
      }
      if (item.excerpt !== undefined) updatePayload.excerpt = item.excerpt;
      if (item.content !== undefined) updatePayload.content = item.content;
      if (item.category !== undefined) updatePayload.category = item.category;
      if (item.coverImage !== undefined) updatePayload.cover_image = item.coverImage;
      if (item.author !== undefined) updatePayload.author = item.author;

      const { data, error } = await supabase
        .from('news')
        .update(updatePayload)
        .eq('id', id)
        .select()
        .single();

      if (error || !data) return this.fallback.updateNews(id, item);

      return {
        id: data.id,
        title: data.title,
        slug: data.slug,
        excerpt: data.excerpt,
        content: data.content,
        category: data.category,
        coverImage: data.cover_image,
        publishedAt: data.published_at,
        author: data.author,
        status: data.status,
      };
    } catch {
      return this.fallback.updateNews(id, item);
    }
  }

  async deleteNews(id: string): Promise<boolean> {
    if (!supabase) return this.fallback.deleteNews(id);
    try {
      const { error } = await supabase.from('news').delete().eq('id', id);
      return !error;
    } catch {
      return this.fallback.deleteNews(id);
    }
  }

  async listAgenda(opts?: ListOptions & { upcomingOnly?: boolean }): Promise<Agenda[]> {
    if (!supabase) return this.fallback.listAgenda(opts);
    try {
      let query = supabase.from('agenda').select('*').order('event_date', { ascending: true });
      if (opts?.upcomingOnly) query = query.eq('status', 'akan-datang');
      if (opts?.limit) query = query.limit(opts.limit);

      const { data, error } = await query;
      if (error || !data) return this.fallback.listAgenda(opts);

      return data.map((d) => ({
        id: d.id,
        title: d.title,
        description: d.description,
        eventDate: d.event_date,
        startTime: d.start_time,
        endTime: d.end_time,
        location: d.location,
        status: d.status,
      }));
    } catch {
      return this.fallback.listAgenda(opts);
    }
  }

  async getAgendaById(id: string): Promise<Agenda | null> {
    if (!supabase) return this.fallback.getAgendaById(id);
    try {
      const { data, error } = await supabase.from('agenda').select('*').eq('id', id).maybeSingle();
      if (error || !data) return this.fallback.getAgendaById(id);
      return {
        id: data.id,
        title: data.title,
        description: data.description,
        eventDate: data.event_date,
        startTime: data.start_time,
        endTime: data.end_time,
        location: data.location,
        status: data.status,
      };
    } catch {
      return this.fallback.getAgendaById(id);
    }
  }

  async createAgenda(item: Omit<Agenda, 'id'>): Promise<Agenda> {
    if (!supabase) return this.fallback.createAgenda(item);
    try {
      const { data, error } = await supabase
        .from('agenda')
        .insert([
          {
            title: item.title,
            description: item.description,
            event_date: item.eventDate,
            start_time: item.startTime,
            end_time: item.endTime,
            location: item.location,
            status: item.status,
          },
        ])
        .select()
        .single();

      if (error || !data) return this.fallback.createAgenda(item);

      return {
        id: data.id,
        title: data.title,
        description: data.description,
        eventDate: data.event_date,
        startTime: data.start_time,
        endTime: data.end_time,
        location: data.location,
        status: data.status,
      };
    } catch {
      return this.fallback.createAgenda(item);
    }
  }

  async updateAgenda(id: string, item: Partial<Agenda>): Promise<Agenda | null> {
    if (!supabase) return this.fallback.updateAgenda(id, item);
    try {
      const { data, error } = await supabase
        .from('agenda')
        .update({
          title: item.title,
          description: item.description,
          event_date: item.eventDate,
          start_time: item.startTime,
          end_time: item.endTime,
          location: item.location,
          status: item.status,
        })
        .eq('id', id)
        .select()
        .single();

      if (error || !data) return this.fallback.updateAgenda(id, item);
      return {
        id: data.id,
        title: data.title,
        description: data.description,
        eventDate: data.event_date,
        startTime: data.start_time,
        endTime: data.end_time,
        location: data.location,
        status: data.status,
      };
    } catch {
      return this.fallback.updateAgenda(id, item);
    }
  }

  async deleteAgenda(id: string): Promise<boolean> {
    if (!supabase) return this.fallback.deleteAgenda(id);
    try {
      const { error } = await supabase.from('agenda').delete().eq('id', id);
      return !error;
    } catch {
      return this.fallback.deleteAgenda(id);
    }
  }

  async listPublications(opts?: ListOptions): Promise<Publication[]> {
    if (!supabase) return this.fallback.listPublications(opts);
    try {
      let query = supabase.from('publications').select('*').order('published_at', { ascending: false });
      if (opts?.category) query = query.eq('category', opts.category);
      if (!opts?.query && opts?.offset === undefined && opts?.limit !== undefined) {
        query = query.limit(opts.limit);
      }

      const { data, error } = await query;
      if (error || !data) return this.fallback.listPublications(opts);

      let items: Publication[] = data.map((d) => ({
        id: d.id,
        title: d.title,
        slug: d.slug,
        description: d.description,
        documentUrl: d.document_url,
        fileSize: d.file_size,
        fileType: d.file_type,
        category: d.category,
        publishedAt: d.published_at,
        status: d.status,
      }));

      if (opts?.query) {
        const q = opts.query.trim().toLowerCase();
        if (q) {
          items = items.filter(
            (p) =>
              p.title.toLowerCase().includes(q) ||
              p.description.toLowerCase().includes(q) ||
              p.category.toLowerCase().includes(q)
          );
        }
      }

      if (opts?.offset !== undefined) items = items.slice(opts.offset);
      if (opts?.limit !== undefined) items = items.slice(0, opts.limit);
      return items;
    } catch {
      return this.fallback.listPublications(opts);
    }
  }

  async getPublicationBySlug(slug: string): Promise<Publication | null> {
    if (!supabase) return this.fallback.getPublicationBySlug(slug);
    try {
      const { data, error } = await supabase
        .from('publications')
        .select('*')
        .eq('slug', slug)
        .maybeSingle();
      if (error || !data) return this.fallback.getPublicationBySlug(slug);
      return {
        id: data.id,
        title: data.title,
        slug: data.slug,
        description: data.description,
        documentUrl: data.document_url,
        fileSize: data.file_size,
        fileType: data.file_type,
        category: data.category,
        publishedAt: data.published_at,
        status: data.status,
      };
    } catch {
      return this.fallback.getPublicationBySlug(slug);
    }
  }

  async createPublication(item: Omit<Publication, 'id' | 'slug'>): Promise<Publication> {
    if (!supabase) return this.fallback.createPublication(item);
    const baseSlug = generateSlug(item.title) || 'dokumen-sop';
    const slug = `${baseSlug}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
    const { data, error } = await supabase
      .from('publications')
      .insert([
        {
          title: item.title,
          slug,
          description: item.description,
          document_url: item.documentUrl,
          file_size: item.fileSize,
          file_type: item.fileType,
          category: item.category,
          published_at: item.publishedAt,
          status: item.status || 'published',
        },
      ])
      .select('id, title, slug, description, file_size, file_type, category, published_at, status')
      .single();

    if (error || !data) {
      throw formatSupabaseWriteError(error, 'menyimpan dokumen SOP');
    }

    return {
      id: data.id,
      title: data.title,
      slug: data.slug,
      description: data.description,
      documentUrl: item.documentUrl,
      fileSize: data.file_size,
      fileType: data.file_type,
      category: data.category,
      publishedAt: data.published_at,
      status: data.status,
    };
  }

  async updatePublication(id: string, item: Partial<Publication>): Promise<Publication | null> {
    if (!supabase) return this.fallback.updatePublication(id, item);

    // Jika yang diedit adalah item contoh (bukan UUID di Supabase), simpan sebagai baris baru di Supabase
    if (!UUID_REGEX.test(id)) {
      return this.createPublication({
        title: item.title || 'Dokumen SOP',
        description: item.description || '',
        documentUrl: item.documentUrl || '#',
        fileSize: item.fileSize,
        fileType: item.fileType || 'PDF',
        category: item.category || 'Regulasi & SOP',
        publishedAt: item.publishedAt || new Date().toISOString(),
        status: item.status || 'published',
      });
    }

    const updatePayload: Record<string, unknown> = {};
    if (item.title !== undefined) {
      updatePayload.title = item.title;
      const baseSlug = generateSlug(item.title) || 'dokumen-sop';
      updatePayload.slug = `${baseSlug}-${id.slice(-4)}`;
    }
    if (item.description !== undefined) updatePayload.description = item.description;
    if (item.documentUrl !== undefined) updatePayload.document_url = item.documentUrl;
    if (item.fileSize !== undefined) updatePayload.file_size = item.fileSize;
    if (item.fileType !== undefined) updatePayload.file_type = item.fileType;
    if (item.category !== undefined) updatePayload.category = item.category;

    const { data, error } = await supabase
      .from('publications')
      .update(updatePayload)
      .eq('id', id)
      .select('id, title, slug, description, file_size, file_type, category, published_at, status')
      .single();

    if (error || !data) {
      throw formatSupabaseWriteError(error, 'memperbarui dokumen SOP');
    }

    return {
      id: data.id,
      title: data.title,
      slug: data.slug,
      description: data.description,
      documentUrl: item.documentUrl ?? '',
      fileSize: data.file_size,
      fileType: data.file_type,
      category: data.category,
      publishedAt: data.published_at,
      status: data.status,
    };
  }

  async deletePublication(id: string): Promise<boolean> {
    if (!supabase) return this.fallback.deletePublication(id);
    if (!UUID_REGEX.test(id)) {
      return this.fallback.deletePublication(id);
    }
    const { error } = await supabase.from('publications').delete().eq('id', id);
    if (error) {
      throw formatSupabaseWriteError(error, 'menghapus dokumen SOP');
    }
    return true;
  }

  async listPhotos(opts?: ListOptions): Promise<Photo[]> {
    if (!supabase) return this.fallback.listPhotos(opts);
    try {
      let query = supabase
        .from('photos')
        .select('*')
        .order('taken_at', { ascending: false })
        .order('created_at', { ascending: false });
      if (opts?.category) query = query.eq('category', opts.category);
      if (opts?.limit) query = query.limit(opts.limit);

      const { data, error } = await query;
      if (error || !data) return this.fallback.listPhotos(opts);

      return data.map((d) => ({
        id: d.id,
        title: d.title,
        description: d.description,
        imageUrl: d.image_url,
        takenAt: d.taken_at,
        category: d.category,
        folderName: d.folder_name || undefined,
        altText: d.alt_text,
      }));
    } catch {
      return this.fallback.listPhotos(opts);
    }
  }

  async createPhoto(item: Omit<Photo, 'id'>): Promise<Photo> {
    const created = await this.createPhotosBatch([item]);
    return created[0];
  }

  async createPhotosBatch(items: Omit<Photo, 'id'>[]): Promise<Photo[]> {
    if (!supabase) return this.fallback.createPhotosBatch(items);
    const payload = items.map((item) => ({
      title: item.title,
      description: item.description || null,
      image_url: item.imageUrl,
      taken_at: item.takenAt || null,
      category: item.category,
      folder_name: item.folderName?.trim() || null,
      alt_text: item.altText || item.title,
    }));

    const { data, error } = await supabase.from('photos').insert(payload).select();
    if (error || !data) {
      throw formatSupabaseWriteError(error, 'menyimpan foto dokumentasi');
    }

    return data.map((d) => ({
      id: d.id,
      title: d.title,
      description: d.description,
      imageUrl: d.image_url,
      takenAt: d.taken_at,
      category: d.category,
      folderName: d.folder_name || undefined,
      altText: d.alt_text,
    }));
  }

  async updatePhoto(id: string, item: Partial<Photo>): Promise<Photo | null> {
    if (!supabase) return this.fallback.updatePhoto(id, item);
    if (!UUID_REGEX.test(id)) return this.fallback.updatePhoto(id, item);

    const updatePayload: Record<string, unknown> = {};
    if (item.title !== undefined) updatePayload.title = item.title;
    if (item.description !== undefined) updatePayload.description = item.description;
    if (item.imageUrl !== undefined) updatePayload.image_url = item.imageUrl;
    if (item.takenAt !== undefined) updatePayload.taken_at = item.takenAt;
    if (item.category !== undefined) updatePayload.category = item.category;
    if (item.folderName !== undefined) updatePayload.folder_name = item.folderName.trim() || null;
    if (item.altText !== undefined) updatePayload.alt_text = item.altText;

    const { data, error } = await supabase
      .from('photos')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single();

    if (error || !data) {
      throw formatSupabaseWriteError(error, 'memperbarui foto');
    }

    return {
      id: data.id,
      title: data.title,
      description: data.description,
      imageUrl: data.image_url,
      takenAt: data.taken_at,
      category: data.category,
      folderName: data.folder_name || undefined,
      altText: data.alt_text,
    };
  }

  async deletePhoto(id: string): Promise<boolean> {
    if (!supabase) return this.fallback.deletePhoto(id);
    if (!UUID_REGEX.test(id)) return this.fallback.deletePhoto(id);
    const { error } = await supabase.from('photos').delete().eq('id', id);
    if (error) {
      throw formatSupabaseWriteError(error, 'menghapus foto');
    }
    return true;
  }

  async deletePhotosByFolder(folderName: string): Promise<boolean> {
    if (!supabase) return this.fallback.deletePhotosByFolder(folderName);
    const { error } = await supabase.from('photos').delete().eq('folder_name', folderName);
    if (error) {
      throw formatSupabaseWriteError(error, 'menghapus folder foto');
    }
    return true;
  }

  async listVideos(opts?: ListOptions): Promise<Video[]> {
    if (!supabase) return this.fallback.listVideos(opts);
    try {
      let query = supabase.from('videos').select('*').order('published_at', { ascending: false });
      if (opts?.category) query = query.eq('category', opts.category);
      if (opts?.limit) query = query.limit(opts.limit);

      const { data, error } = await query;
      if (error || !data) return this.fallback.listVideos(opts);

      return data.map((d) => ({
        id: d.id,
        title: d.title,
        description: d.description,
        thumbnailUrl: d.thumbnail_url,
        videoUrl: d.video_url,
        duration: d.duration,
        category: d.category,
        publishedAt: d.published_at,
      }));
    } catch {
      return this.fallback.listVideos(opts);
    }
  }

  async createVideo(item: Omit<Video, 'id'>): Promise<Video> {
    if (!supabase) return this.fallback.createVideo(item);
    const { data, error } = await supabase
      .from('videos')
      .insert([
        {
          title: item.title,
          description: item.description,
          thumbnail_url: item.thumbnailUrl,
          video_url: item.videoUrl,
          duration: item.duration,
          category: item.category,
          published_at: item.publishedAt,
        },
      ])
      .select('id, title, description, thumbnail_url, duration, category, published_at')
      .single();

    if (error || !data) {
      throw formatSupabaseWriteError(error, 'menyimpan video edukasi');
    }

    return {
      id: data.id,
      title: data.title,
      description: data.description,
      thumbnailUrl: data.thumbnail_url,
      videoUrl: item.videoUrl,
      duration: data.duration,
      category: data.category,
      publishedAt: data.published_at,
    };
  }

  async deleteVideo(id: string): Promise<boolean> {
    if (!supabase) return this.fallback.deleteVideo(id);
    if (!UUID_REGEX.test(id)) return this.fallback.deleteVideo(id);
    const { error } = await supabase.from('videos').delete().eq('id', id);
    if (error) {
      throw formatSupabaseWriteError(error, 'menghapus video edukasi');
    }
    return true;
  }

  async getProfile(): Promise<ProfileContact> {
    if (!supabase) return this.fallback.getProfile();
    try {
      const { data, error } = await supabase.from('site_profile').select('*').eq('id', 1).single();
      if (error || !data) return this.fallback.getProfile();

      let socialLinks = [];
      let siteSettings = defaultSiteSettings;
      let profileDetail = defaultProfileDetail;
      let services = defaultServices;

      if (Array.isArray(data.social_links)) {
        socialLinks = data.social_links;
      } else if (data.social_links && typeof data.social_links === 'object') {
        socialLinks = Array.isArray(data.social_links.links) ? data.social_links.links : [];
        if (data.social_links.siteSettings) {
          siteSettings = {
            theme: normalizeThemeSettings(data.social_links.siteSettings.theme),
            header: { ...defaultSiteSettings.header, ...(data.social_links.siteSettings.header || {}) },
            navbar: { ...defaultSiteSettings.navbar, ...(data.social_links.siteSettings.navbar || {}) },
            hero: { ...defaultSiteSettings.hero, ...(data.social_links.siteSettings.hero || {}) },
            welcome: { ...defaultSiteSettings.welcome, ...(data.social_links.siteSettings.welcome || {}) },
            sidebar: { ...defaultSiteSettings.sidebar, ...(data.social_links.siteSettings.sidebar || {}) },
            agendaPubSection: { ...defaultSiteSettings.agendaPubSection, ...(data.social_links.siteSettings.agendaPubSection || {}) },
            gallerySection: { ...defaultSiteSettings.gallerySection, ...(data.social_links.siteSettings.gallerySection || {}) },
            videoSection: { ...defaultSiteSettings.videoSection, ...(data.social_links.siteSettings.videoSection || {}) },
            footer: { ...defaultSiteSettings.footer, ...(data.social_links.siteSettings.footer || {}) },
          };
        }
        if (data.social_links.profileDetail) {
          profileDetail = {
            ...defaultProfileDetail,
            ...data.social_links.profileDetail,
          };
        }
        if (Array.isArray(data.social_links.services) && data.social_links.services.length > 0) {
          services = data.social_links.services;
        }
      }

      const resProfile: ProfileContact = {
        institutionName: data.institution_name,
        motto: data.motto,
        description: data.description,
        logoUrl: data.logo_url || '',
        address: data.address,
        phone: data.phone,
        email: data.email,
        officeHours: data.office_hours,
        socialLinks,
        siteSettings,
        profileDetail,
        services,
        verified: data.verified,
      };

      // Simpan ke local cache untuk fallback offline
      this.fallback.updateProfile(resProfile);
      return resProfile;
    } catch {
      return this.fallback.getProfile();
    }
  }

  async updateProfile(profile: Partial<ProfileContact>): Promise<ProfileContact> {
    if (!supabase) return this.fallback.updateProfile(profile);
    try {
      const current = await this.getProfile();
      const updatedProfile: ProfileContact = {
        institutionName: profile.institutionName ?? current.institutionName,
        motto: profile.motto ?? current.motto,
        description: profile.description ?? current.description,
        logoUrl: profile.logoUrl !== undefined ? profile.logoUrl : current.logoUrl,
        address: profile.address ?? current.address,
        phone: profile.phone ?? current.phone,
        email: profile.email ?? current.email,
        officeHours: profile.officeHours ?? current.officeHours,
        socialLinks: profile.socialLinks ?? current.socialLinks,
        siteSettings: profile.siteSettings ?? current.siteSettings ?? defaultSiteSettings,
        profileDetail: profile.profileDetail ?? current.profileDetail ?? defaultProfileDetail,
        services: profile.services ?? current.services ?? defaultServices,
        verified: profile.verified ?? current.verified,
      };

      const payload = {
        id: 1,
        institution_name: updatedProfile.institutionName,
        motto: updatedProfile.motto,
        description: updatedProfile.description,
        logo_url: updatedProfile.logoUrl,
        address: updatedProfile.address,
        phone: updatedProfile.phone,
        email: updatedProfile.email,
        office_hours: updatedProfile.officeHours,
        social_links: {
          links: updatedProfile.socialLinks,
          siteSettings: updatedProfile.siteSettings,
          profileDetail: updatedProfile.profileDetail,
          services: updatedProfile.services,
        },
        verified: updatedProfile.verified,
      };

      const { data, error } = await supabase
        .from('site_profile')
        .upsert(payload)
        .select()
        .single();

      if (error || !data) return this.fallback.updateProfile(profile);

      // Simpan ke local cache
      this.fallback.updateProfile(updatedProfile);
      return updatedProfile;
    } catch {
      return this.fallback.updateProfile(profile);
    }
  }

  async getSiteSettings(): Promise<SiteSettings> {
    const profile = await this.getProfile();
    return profile.siteSettings || defaultSiteSettings;
  }

  async updateSiteSettings(settings: Partial<SiteSettings>): Promise<SiteSettings> {
    const current = await this.getSiteSettings();
    const updatedSettings: SiteSettings = {
      theme: normalizeThemeSettings({ ...current.theme, ...(settings.theme || {}) }),
      header: { ...current.header, ...(settings.header || {}) },
      navbar: { ...current.navbar, ...(settings.navbar || {}) },
      hero: { ...current.hero, ...(settings.hero || {}) },
      welcome: { ...current.welcome, ...(settings.welcome || {}) },
      sidebar: { ...current.sidebar, ...(settings.sidebar || {}) },
      agendaPubSection: { ...current.agendaPubSection, ...(settings.agendaPubSection || {}) },
      gallerySection: { ...current.gallerySection, ...(settings.gallerySection || {}) },
      videoSection: { ...current.videoSection, ...(settings.videoSection || {}) },
      footer: { ...current.footer, ...(settings.footer || {}) },
    };

    await this.updateProfile({ siteSettings: updatedSettings });
    return updatedSettings;
  }

  getProfileSync(): ProfileContact {
    return this.fallback.getProfileSync();
  }

  getSiteSettingsSync(): SiteSettings {
    return this.fallback.getSiteSettingsSync();
  }

  async getServices(): Promise<ServiceItem[]> {
    const profile = await this.getProfile();
    return profile.services && profile.services.length > 0 ? profile.services : defaultServices;
  }

  async updateServices(services: ServiceItem[]): Promise<ServiceItem[]> {
    await this.updateProfile({ services });
    return services;
  }

  async getProfileDetail(): Promise<ProfileDetail> {
    const profile = await this.getProfile();
    return profile.profileDetail || defaultProfileDetail;
  }

  async updateProfileDetail(detail: Partial<ProfileDetail>): Promise<ProfileDetail> {
    const current = await this.getProfileDetail();
    const updated: ProfileDetail = { ...current, ...detail };
    await this.updateProfile({ profileDetail: updated });
    return updated;
  }

  async resetToSampleData(): Promise<void> {
    return this.fallback.resetToSampleData();
  }
}

// Instance default: gunakan Supabase jika terhubung, fallback ke LocalStorage
export const contentRepository: ContentRepository = new SupabaseContentRepository();
