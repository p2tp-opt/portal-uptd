// src/types/content.ts
// Mengikuti SCHEMA.md dan PRD Bagian 12

import { SiteSettings } from './siteSettings';
export * from './siteSettings';

export type ISODate = string;      // Contoh: "2026-11-11"
export type ISODateTime = string;  // Contoh: "2026-11-11T09:48:00+08:00"

export type ContentStatus = 'draft' | 'published' | 'archived';

export interface News {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;          // Teks markdown atau paragraf bersih, bukan HTML mentah
  category: string;
  coverImage?: string;
  publishedAt: ISODateTime;
  author: string;
  status?: ContentStatus;
  isSample?: boolean;       // Penanda data contoh/mock
}

export type AgendaStatus = 'akan-datang' | 'berlangsung' | 'selesai' | 'dibatalkan';

export interface Agenda {
  id: string;
  title: string;
  description: string;
  eventDate: ISODate;
  startTime?: string;       // Contoh: "09:00"
  endTime?: string;         // Contoh: "12:00"
  location?: string;
  status: AgendaStatus;
  isSample?: boolean;
}

export interface Publication {
  id: string;
  title: string;
  slug: string;
  description: string;
  documentUrl?: string;
  coverImage?: string;
  publishedAt: ISODateTime;
  category: string;
  fileSize?: string;
  fileType?: string;
  status?: ContentStatus;
  isSample?: boolean;
}

export interface Photo {
  id: string;
  title: string;
  description?: string;
  imageUrl: string;
  takenAt?: ISODate;
  category: string;
  folderName?: string;
  altText: string;          // Wajib untuk aksesibilitas (WCAG AA)
  isSample?: boolean;
}

export interface Video {
  id: string;
  title: string;
  description?: string;
  thumbnailUrl: string;
  videoUrl: string;         // YouTube URL aman (youtube-nocookie.com)
  publishedAt: ISODateTime;
  category: string;
  duration?: string;
  isSample?: boolean;
}

export interface SocialLink {
  platform: 'youtube' | 'instagram' | 'facebook' | 'x' | 'tiktok' | 'whatsapp' | 'lainnya';
  url: string;
  label: string;
}

export interface ServiceItem {
  id: string;
  title: string;
  tag: string;
  description: string;
  icon: string; // 'radio' | 'flask' | 'stethoscope' | 'sprout' | 'shield' | 'bug' | 'check' | 'award'
  pointsTitle: string;
  points: string[];
}

export interface OrgMember {
  id: string;
  role: string;
  name: string;
  section: string;
}

export type LeaderFrameStyle = 'gold-classic' | 'emerald-formal' | 'modern-clean';

export interface LeaderHistoryItem {
  id: string;
  name: string;
  period: string;
  photoUrl: string;
  frameStyle?: LeaderFrameStyle;
  summary?: string;
}

export interface ProfileDetail {
  aboutTitle: string;
  aboutParagraphs: string[];
  vision?: string;
  missions?: string[];
  dutiesTitle: string;
  duties: string[];
  structureTitle: string;
  structureDescription: string;
  structureImageUrl?: string;
  organizationMembers: OrgMember[];
  historyTitle?: string;
  historyDescription?: string;
  leaderHistory?: LeaderHistoryItem[];
}

export interface ProfileContact {
  institutionName: string;
  motto: string;
  description: string;
  logoUrl?: string;         // URL atau data URL logo instansi (bisa diatur via CMS)
  address?: string;
  phone?: string;
  email?: string;
  officeHours?: string;
  socialLinks: SocialLink[];
  siteSettings?: SiteSettings;
  profileDetail?: ProfileDetail;
  services?: ServiceItem[];
  verified: boolean;        // false selama masih data placeholder
}

export interface ListOptions {
  limit?: number;
  offset?: number;
  category?: string;
  query?: string;
}
