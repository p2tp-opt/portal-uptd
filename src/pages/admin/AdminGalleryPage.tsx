import React, { useEffect, useState, useRef, useMemo } from 'react';
import {
  Plus,
  Trash2,
  X,
  Camera,
  PlayCircle,
  CalendarDays,
  Upload,
  Folder,
  FolderPlus,
  Images,
  CheckCircle,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { Photo, Video } from '../../types/content';
import {
  contentRepository,
  uploadGalleryImageFile,
  uploadVideoFile,
} from '../../services/contentRepository';
import { formatDateWITA } from '../../utils/date';
import { processImageFile } from '../../utils/fileUpload';

interface QueuedPhotoFile {
  id: string;
  file: File;
  previewUrl: string;
  title: string;
}

const IMAGE_FILE_REGEX = /\.(jpe?g|png|webp|gif|bmp)$/i;

export const AdminGalleryPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'foto' | 'video'>('foto');
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFolderFilter, setSelectedFolderFilter] = useState<string>('ALL');
  const [pageSuccess, setPageSuccess] = useState('');
  const [pageError, setPageError] = useState('');

  // Modal Foto / Folder Foto
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [photoModalError, setPhotoModalError] = useState('');
  const [queuedFiles, setQueuedFiles] = useState<QueuedPhotoFile[]>([]);
  const photoFileInputRef = useRef<HTMLInputElement>(null);
  const photoFolderInputRef = useRef<HTMLInputElement>(null);

  const [photoForm, setPhotoForm] = useState({
    folderName: '',
    title: '',
    description: '',
    imageUrl: '',
    category: 'Pengamatan Lapangan',
    altText: '',
    takenAt: new Date().toISOString().split('T')[0],
  });

  // Modal Video
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [savingVideo, setSavingVideo] = useState(false);
  const [videoModalError, setVideoModalError] = useState('');
  const [uploadedVideoLabel, setUploadedVideoLabel] = useState('');
  const videoThumbInputRef = useRef<HTMLInputElement>(null);
  const videoFileInputRef = useRef<HTMLInputElement>(null);
  const [videoForm, setVideoForm] = useState({
    title: '',
    description: '',
    thumbnailUrl: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80',
    videoUrl: '',
    category: 'Pengendalian Hayati',
    duration: '06:30',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [p, v] = await Promise.all([
        contentRepository.listPhotos(),
        contentRepository.listVideos(),
      ]);
      setPhotos(p);
      setVideos(v);
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Gagal memuat data galeri.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Aktifkan atribut webkitdirectory pada input pilih folder komputer
  useEffect(() => {
    if (photoModalOpen && photoFolderInputRef.current) {
      photoFolderInputRef.current.setAttribute('webkitdirectory', '');
      photoFolderInputRef.current.setAttribute('directory', '');
    }
  }, [photoModalOpen]);

  const clearQueuedFiles = () => {
    setQueuedFiles((prev) => {
      prev.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      return [];
    });
  };

  const folderGroups = useMemo(() => {
    const map = new Map<string, Photo[]>();
    let ungroupedCount = 0;
    for (const p of photos) {
      const folder = p.folderName?.trim();
      if (folder) {
        const list = map.get(folder) || [];
        list.push(p);
        map.set(folder, list);
      } else {
        ungroupedCount += 1;
      }
    }
    return {
      folders: Array.from(map.entries()).map(([name, items]) => ({ name, items })),
      ungroupedCount,
    };
  }, [photos]);

  const videoCategorySuggestions = useMemo(() => {
    const defaults = ['Pengendalian Hayati', 'Edukasi Ekologi', 'Praktik Lapang'];
    const set = new Set<string>(defaults);
    for (const v of videos) {
      const c = v.category?.trim();
      if (c) set.add(c);
    }
    return Array.from(set);
  }, [videos]);

  const filteredPhotos = useMemo(() => {
    if (selectedFolderFilter === 'ALL') return photos;
    if (selectedFolderFilter === 'UNGROUPED') {
      return photos.filter((p) => !p.folderName?.trim());
    }
    return photos.filter((p) => p.folderName?.trim() === selectedFolderFilter);
  }, [photos, selectedFolderFilter]);

  const openPhotoModal = (prefillFolder = '') => {
    clearQueuedFiles();
    setPhotoModalError('');
    setUploadProgress('');
    setPhotoForm({
      folderName: prefillFolder,
      title: '',
      description: '',
      imageUrl: '',
      category: 'Pengamatan Lapangan',
      altText: '',
      takenAt: new Date().toISOString().split('T')[0],
    });
    setPhotoModalOpen(true);
  };

  const closePhotoModal = () => {
    if (savingPhoto) return;
    clearQueuedFiles();
    setPhotoModalOpen(false);
  };

  const handleFilesSelected = (fileList: FileList | null, fromFolderPicker = false) => {
    if (!fileList || fileList.length === 0) return;
    setPhotoModalError('');

    const filesArray = Array.from(fileList).filter(
      (f) => f.type.startsWith('image/') || IMAGE_FILE_REGEX.test(f.name)
    );

    if (filesArray.length === 0) {
      setPhotoModalError('Tidak ada file gambar (.jpg, .png, .webp) yang ditemukan pada pilihan tersebut.');
      return;
    }

    if (fromFolderPicker) {
      const relPath = (filesArray[0] as File & { webkitRelativePath?: string }).webkitRelativePath;
      const detectedFolder = relPath ? relPath.split('/')[0] : '';
      if (detectedFolder && !photoForm.folderName.trim()) {
        setPhotoForm((prev) => ({ ...prev, folderName: detectedFolder }));
      }
    }

    const added: QueuedPhotoFile[] = filesArray.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      title: file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
    }));

    setQueuedFiles((prev) => [...prev, ...added]);
  };

  const handleRemoveQueuedFile = (id: string) => {
    setQueuedFiles((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleDeletePhoto = async (id: string, title: string) => {
    if (!window.confirm(`Hapus foto "${title}"?`)) return;
    setPageError('');
    try {
      await contentRepository.deletePhoto(id);
      setPageSuccess(`Foto "${title}" berhasil dihapus.`);
      setTimeout(() => setPageSuccess(''), 3500);
      await loadData();
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Gagal menghapus foto.');
    }
  };

  const handleDeleteFolder = async (folderName: string) => {
    if (
      !window.confirm(
        `Hapus seluruh isi folder "${folderName}"? Semua foto di dalam folder ini akan dihapus permanen.`
      )
    ) {
      return;
    }
    setPageError('');
    try {
      await contentRepository.deletePhotosByFolder(folderName);
      setSelectedFolderFilter('ALL');
      setPageSuccess(`Folder "${folderName}" beserta seluruh fotonya berhasil dihapus.`);
      setTimeout(() => setPageSuccess(''), 4000);
      await loadData();
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Gagal menghapus folder foto.');
    }
  };

  const handleDeleteVideo = async (id: string, title: string) => {
    if (!window.confirm(`Hapus video "${title}"?`)) return;
    setPageError('');
    try {
      await contentRepository.deleteVideo(id);
      setPageSuccess(`Video "${title}" berhasil dihapus.`);
      setTimeout(() => setPageSuccess(''), 3500);
      await loadData();
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Gagal menghapus video.');
    }
  };

  const handleAddPhotoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhotoModalError('');
    setPageError('');

    const folderName = photoForm.folderName.trim();

    if (queuedFiles.length === 0 && !photoForm.imageUrl.trim()) {
      setPhotoModalError(
        'Silakan pilih 1 atau banyak foto (atau pilih 1 folder dari komputer), atau tempel URL gambar terlebih dahulu.'
      );
      return;
    }

    setSavingPhoto(true);
    try {
      if (queuedFiles.length > 0) {
        const itemsToSave: Omit<Photo, 'id'>[] = [];
        for (let i = 0; i < queuedFiles.length; i += 1) {
          const entry = queuedFiles[i];
          setUploadProgress(`Mengunggah ${i + 1} / ${queuedFiles.length} foto...`);
          const uploadedUrl = await uploadGalleryImageFile(entry.file, folderName || undefined);
          const itemTitle =
            entry.title.trim() ||
            photoForm.title.trim() ||
            `Dokumentasi ${folderName || photoForm.category} #${i + 1}`;
          itemsToSave.push({
            title: itemTitle,
            description: photoForm.description.trim() || undefined,
            imageUrl: uploadedUrl,
            category: photoForm.category,
            folderName: folderName || undefined,
            altText: itemTitle,
            takenAt: photoForm.takenAt,
          });
        }

        setUploadProgress(`Menyimpan ${itemsToSave.length} foto ke database...`);
        await contentRepository.createPhotosBatch(itemsToSave);

        clearQueuedFiles();
        setPhotoModalOpen(false);
        if (folderName) {
          setSelectedFolderFilter(folderName);
        }
        setPageSuccess(
          folderName
            ? `${itemsToSave.length} foto berhasil ditambahkan ke folder "${folderName}".`
            : `${itemsToSave.length} foto berhasil ditambahkan.`
        );
        setTimeout(() => setPageSuccess(''), 5000);
        await loadData();
      } else {
        const singleTitle =
          photoForm.title.trim() || (folderName ? `Dokumentasi ${folderName}` : 'Dokumentasi UPTD P2TP');
        setUploadProgress('Menyimpan foto...');
        await contentRepository.createPhoto({
          title: singleTitle,
          description: photoForm.description.trim() || undefined,
          imageUrl: photoForm.imageUrl.trim(),
          category: photoForm.category,
          folderName: folderName || undefined,
          altText: photoForm.altText.trim() || singleTitle,
          takenAt: photoForm.takenAt,
        });
        setPhotoModalOpen(false);
        if (folderName) {
          setSelectedFolderFilter(folderName);
        }
        setPageSuccess(
          folderName
            ? `Foto berhasil ditambahkan ke folder "${folderName}".`
            : 'Foto berhasil ditambahkan.'
        );
        setTimeout(() => setPageSuccess(''), 4000);
        await loadData();
      }
    } catch (err) {
      setPhotoModalError(err instanceof Error ? err.message : 'Gagal menyimpan foto ke database.');
    } finally {
      setSavingPhoto(false);
      setUploadProgress('');
    }
  };

  const openVideoModal = () => {
    setVideoModalError('');
    setUploadedVideoLabel('');
    setVideoForm({
      title: '',
      description: '',
      thumbnailUrl: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80',
      videoUrl: '',
      category: 'Pengendalian Hayati',
      duration: '06:30',
    });
    setVideoModalOpen(true);
  };

  const handleVideoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setVideoModalError('');
    setUploadingVideo(true);
    try {
      const res = await uploadVideoFile(file);
      setUploadedVideoLabel(`${file.name} (${res.size})`);
      setVideoForm((prev) => ({
        ...prev,
        videoUrl: res.url,
        title: prev.title.trim() ? prev.title : file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
      }));
    } catch (err) {
      setVideoModalError(err instanceof Error ? err.message : 'Gagal mengunggah berkas video.');
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleAddVideoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setVideoModalError('');
    setPageError('');

    if (!videoForm.videoUrl.trim()) {
      setVideoModalError('Silakan unggah file video (MP4 / MOV) atau masukkan tautan video YouTube / HTTPS.');
      return;
    }

    setSavingVideo(true);
    try {
      await contentRepository.createVideo({
        title: videoForm.title.trim(),
        description: videoForm.description.trim(),
        thumbnailUrl: videoForm.thumbnailUrl.trim(),
        videoUrl: videoForm.videoUrl.trim(),
        category: videoForm.category.trim() || 'Edukasi OPT',
        duration: videoForm.duration.trim(),
        publishedAt: new Date().toISOString(),
      });
      setVideoModalOpen(false);
      setPageSuccess(`Video "${videoForm.title.trim()}" berhasil disimpan.`);
      setTimeout(() => setPageSuccess(''), 4000);
      await loadData();
    } catch (err) {
      setVideoModalError(err instanceof Error ? err.message : 'Gagal menyimpan video.');
    } finally {
      setSavingVideo(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-extrabold text-primary">
            Kelola Galeri Dokumentasi &amp; Video
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Kelompokkan banyak foto kegiatan ke dalam folder/album atau tambahkan video edukasi penanganan hama penyakit.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (activeTab === 'foto' ? openPhotoModal('') : openVideoModal())}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary hover:bg-secondary text-on-primary font-heading text-xs font-bold rounded-xl transition-all shadow-sm self-start sm:self-auto"
        >
          {activeTab === 'foto' ? (
            <>
              <FolderPlus className="w-4 h-4 text-kaltim-gold" />
              <span>Tambah Foto / Folder Foto</span>
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              <span>Tambah Video Baru</span>
            </>
          )}
        </button>
      </div>

      {pageSuccess && (
        <div className="p-3.5 rounded-xl bg-badge-activity-bg text-badge-activity-text text-xs flex items-center gap-2 border border-secondary/30">
          <CheckCircle className="w-4 h-4 flex-shrink-0" />
          <span className="font-heading font-bold">{pageSuccess}</span>
        </div>
      )}

      {pageError && (
        <div className="p-3.5 rounded-xl bg-badge-opt-bg text-badge-opt-text text-xs flex items-center gap-2 border border-red-200">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{pageError}</span>
        </div>
      )}

      {/* Tab Switcher */}
      <div className="flex items-center gap-2 bg-surface-container-lowest p-2 rounded-xl border border-border-subtle self-start shadow-xs">
        <button
          type="button"
          onClick={() => setActiveTab('foto')}
          className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-heading font-semibold transition-colors ${
            activeTab === 'foto'
              ? 'bg-secondary text-on-secondary shadow-xs'
              : 'text-on-surface hover:bg-surface-container'
          }`}
        >
          <Camera className="w-4 h-4" />
          <span>Foto Dokumentasi ({photos.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('video')}
          className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-heading font-semibold transition-colors ${
            activeTab === 'video'
              ? 'bg-secondary text-on-secondary shadow-xs'
              : 'text-on-surface hover:bg-surface-container'
          }`}
        >
          <PlayCircle className="w-4 h-4" />
          <span>Video Edukasi ({videos.length})</span>
        </button>
      </div>

      {/* Konten Foto */}
      {loading ? (
        <div className="p-8 text-center text-xs text-text-muted">Memuat galeri...</div>
      ) : activeTab === 'foto' ? (
        <div className="flex flex-col gap-5">
          {/* Bar Filter Folder Foto */}
          <div className="bg-surface-container-lowest p-3.5 rounded-2xl border border-border-subtle shadow-xs flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-heading font-bold text-text-muted mr-1 flex items-center gap-1">
              <Folder className="w-3.5 h-3.5 text-secondary" />
              <span>Folder:</span>
            </span>

            <button
              type="button"
              onClick={() => setSelectedFolderFilter('ALL')}
              className={`px-3 py-1 rounded-full text-xs font-heading font-semibold transition-colors ${
                selectedFolderFilter === 'ALL'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
              }`}
            >
              Semua ({photos.length})
            </button>

            {folderGroups.folders.map((folder) => (
              <button
                key={folder.name}
                type="button"
                onClick={() => setSelectedFolderFilter(folder.name)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-heading font-semibold transition-colors ${
                  selectedFolderFilter === folder.name
                    ? 'bg-secondary text-on-secondary'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                <Folder className="w-3.5 h-3.5" />
                <span>{folder.name}</span>
                <span className="opacity-80">({folder.items.length})</span>
              </button>
            ))}

            {folderGroups.ungroupedCount > 0 && (
              <button
                type="button"
                onClick={() => setSelectedFolderFilter('UNGROUPED')}
                className={`px-3 py-1 rounded-full text-xs font-heading font-semibold transition-colors ${
                  selectedFolderFilter === 'UNGROUPED'
                    ? 'bg-secondary text-on-secondary'
                    : 'bg-surface-container-low text-text-muted hover:bg-surface-container'
                }`}
              >
                Tanpa Folder ({folderGroups.ungroupedCount})
              </button>
            )}
          </div>

          {/* Header Aksi Folder Terpilih */}
          {selectedFolderFilter !== 'ALL' && selectedFolderFilter !== 'UNGROUPED' && (
            <div className="p-4 rounded-2xl bg-surface-container-low border border-border-subtle flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-secondary text-on-secondary flex items-center justify-center">
                  <Folder className="w-4 h-4 text-kaltim-gold" />
                </div>
                <div>
                  <div className="font-heading font-bold text-sm text-primary">
                    Folder: {selectedFolderFilter}
                  </div>
                  <div className="text-[11px] text-text-muted">
                    {filteredPhotos.length} foto tersimpan dalam folder ini
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openPhotoModal(selectedFolderFilter)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-secondary hover:bg-primary text-on-secondary rounded-xl font-heading font-bold text-xs transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 text-kaltim-gold" />
                  <span>Tambah Foto ke Folder Ini</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteFolder(selectedFolderFilter)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface-container-lowest hover:bg-error hover:text-white text-error border border-border-subtle rounded-xl font-heading font-bold text-xs transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus Folder</span>
                </button>
              </div>
            </div>
          )}

          {/* Grid Foto */}
          {filteredPhotos.length === 0 ? (
            <div className="p-10 text-center bg-surface-container-lowest rounded-2xl border border-border-subtle text-xs text-text-muted">
              Belum ada foto pada tampilan ini. Klik tombol <strong>Tambah Foto / Folder Foto</strong> untuk mengunggah.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredPhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="bg-surface-container-lowest rounded-2xl overflow-hidden border border-border-subtle shadow-xs flex flex-col group"
                >
                  <div className="relative aspect-[4/3] bg-surface-container-high overflow-hidden">
                    <img
                      src={photo.imageUrl}
                      alt={photo.altText}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleDeletePhoto(photo.id, photo.title)}
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/70 hover:bg-error text-white transition-colors"
                      title="Hapus foto"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <div className="absolute bottom-2 left-2 flex flex-wrap gap-1">
                      <span className="bg-primary/80 text-on-primary text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {photo.category}
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 flex flex-col gap-1 flex-1 justify-between">
                    <div>
                      {photo.folderName && (
                        <button
                          type="button"
                          onClick={() => setSelectedFolderFilter(photo.folderName || 'ALL')}
                          className="inline-flex items-center gap-1 text-[10px] font-heading font-bold text-secondary bg-badge-activity-bg px-2 py-0.5 rounded-full mb-1.5 hover:underline"
                        >
                          <Folder className="w-3 h-3" />
                          <span className="truncate max-w-[160px]">{photo.folderName}</span>
                        </button>
                      )}
                      <h3 className="font-heading font-bold text-xs text-primary line-clamp-1">
                        {photo.title}
                      </h3>
                      <span className="text-[11px] text-text-muted line-clamp-1">
                        Alt: {photo.altText}
                      </span>
                    </div>
                    {photo.takenAt && (
                      <span className="text-[10px] text-text-muted flex items-center gap-1 mt-1.5 pt-1.5 border-t border-border-subtle">
                        <CalendarDays className="w-3 h-3 text-secondary" />
                        <span>{formatDateWITA(photo.takenAt)}</span>
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {videos.map((vid) => (
            <div
              key={vid.id}
              className="bg-surface-container-lowest rounded-2xl overflow-hidden border border-border-subtle shadow-xs flex flex-col"
            >
              <div className="relative aspect-video bg-surface-container-high overflow-hidden">
                <img
                  src={vid.thumbnailUrl}
                  alt={vid.title}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => handleDeleteVideo(vid.id, vid.title)}
                  className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/70 hover:bg-error text-white transition-colors"
                  title="Hapus video"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                {vid.duration && (
                  <div className="absolute bottom-2 right-2 bg-primary/90 text-on-primary text-[10px] font-bold px-2 py-0.5 rounded">
                    {vid.duration}
                  </div>
                )}
              </div>

              <div className="p-4 flex flex-col gap-1.5 flex-1 justify-between">
                <div>
                  <span className="text-[10px] text-secondary font-bold uppercase tracking-wider">
                    {vid.category}
                  </span>
                  <h3 className="font-heading font-bold text-xs sm:text-sm text-primary line-clamp-2 mt-0.5">
                    {vid.title}
                  </h3>
                  <p className="text-[11px] text-text-muted line-clamp-2 mt-1">
                    {vid.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Tambah Foto / Folder Foto */}
      {photoModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-surface-container-lowest max-w-2xl w-full rounded-3xl p-6 sm:p-8 shadow-2xl border border-border-subtle max-h-[92vh] overflow-y-auto flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <div>
                <h2 className="text-lg font-heading font-extrabold text-primary">
                  Tambah Foto atau Folder Foto Dokumentasi
                </h2>
                <p className="text-[11px] text-text-muted">
                  Anda dapat memilih banyak foto sekaligus atau mengunggah satu folder langsung ke dalam satu album.
                </p>
              </div>
              <button
                type="button"
                disabled={savingPhoto}
                onClick={closePhotoModal}
                className="p-1.5 rounded-lg text-outline hover:text-primary transition-colors disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {photoModalError && (
              <div className="p-3 rounded-xl bg-badge-opt-bg text-badge-opt-text text-xs flex items-start gap-2 border border-red-200">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{photoModalError}</span>
              </div>
            )}

            <form onSubmit={handleAddPhotoSubmit} className="flex flex-col gap-4 text-xs">
              {/* Nama Folder / Album */}
              <div className="p-4 rounded-2xl bg-surface-container-low border border-border-subtle flex flex-col gap-2">
                <label className="font-heading font-bold text-on-surface flex items-center gap-1.5">
                  <Folder className="w-4 h-4 text-secondary" />
                  <span>Nama Folder / Album Foto</span>
                </label>
                <input
                  type="text"
                  value={photoForm.folderName}
                  onChange={(e) => setPhotoForm({ ...photoForm, folderName: e.target.value })}
                  placeholder="Contoh: Bimtek Pengendalian OPT PPU 2026 (kosongkan jika foto lepas)"
                  className="w-full px-3 py-2 bg-surface-container-lowest rounded-xl border border-border-subtle focus:outline-none focus:ring-2 focus:ring-kaltim-gold font-semibold"
                />
                {folderGroups.folders.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[10px] text-text-muted">Atau pilih folder yang sudah ada:</span>
                    {folderGroups.folders.map((f) => (
                      <button
                        key={f.name}
                        type="button"
                        onClick={() => setPhotoForm({ ...photoForm, folderName: f.name })}
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-heading font-bold transition-colors ${
                          photoForm.folderName.trim() === f.name
                            ? 'bg-secondary text-on-secondary'
                            : 'bg-surface-container-lowest border border-border-subtle text-primary hover:bg-surface-container'
                        }`}
                      >
                        {f.name} ({f.items.length})
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Kategori & Tanggal */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-heading font-bold text-on-surface">Kategori</label>
                  <select
                    value={photoForm.category}
                    onChange={(e) => setPhotoForm({ ...photoForm, category: e.target.value })}
                    className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-border-subtle focus:outline-none focus:ring-2 focus:ring-kaltim-gold"
                  >
                    <option value="Pengamatan Lapangan">Pengamatan Lapangan</option>
                    <option value="Laboratorium APH">Laboratorium APH</option>
                    <option value="Penyuluhan & Bimtek">Penyuluhan &amp; Bimtek</option>
                    <option value="Dokumentasi Kegiatan">Dokumentasi Kegiatan</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-heading font-bold text-on-surface">Tanggal Pengambilan</label>
                  <input
                    type="date"
                    value={photoForm.takenAt}
                    onChange={(e) => setPhotoForm({ ...photoForm, takenAt: e.target.value })}
                    className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-border-subtle focus:outline-none focus:ring-2 focus:ring-kaltim-gold"
                  />
                </div>
              </div>

              {/* Unggah Banyak Foto atau Satu Folder dari Komputer */}
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-heading font-bold text-on-surface">
                    Pilih Foto / Folder dari Komputer
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={photoFileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        handleFilesSelected(e.target.files, false);
                        e.target.value = '';
                      }}
                    />
                    <input
                      ref={photoFolderInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        handleFilesSelected(e.target.files, true);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      disabled={savingPhoto}
                      onClick={() => photoFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-secondary text-on-secondary rounded-lg font-heading font-bold text-xs hover:bg-primary transition-colors shadow-xs disabled:opacity-50"
                    >
                      <Images className="w-3.5 h-3.5 text-kaltim-gold" />
                      <span>Pilih Banyak Foto</span>
                    </button>
                    <button
                      type="button"
                      disabled={savingPhoto}
                      onClick={() => photoFolderInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary text-on-primary rounded-lg font-heading font-bold text-xs hover:bg-secondary transition-colors shadow-xs disabled:opacity-50"
                    >
                      <FolderPlus className="w-3.5 h-3.5 text-kaltim-gold" />
                      <span>Pilih 1 Folder Komputer</span>
                    </button>
                  </div>
                </div>

                {/* Antrean Banyak Foto */}
                {queuedFiles.length > 0 ? (
                  <div className="p-3 rounded-2xl bg-surface-container-low border border-border-subtle flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="font-heading font-bold text-primary text-xs">
                        {queuedFiles.length} foto siap diunggah ke{' '}
                        {photoForm.folderName.trim()
                          ? `folder "${photoForm.folderName.trim()}"`
                          : 'galeri'}
                      </span>
                      <button
                        type="button"
                        disabled={savingPhoto}
                        onClick={clearQueuedFiles}
                        className="text-[11px] font-heading font-bold text-error hover:underline disabled:opacity-50"
                      >
                        Kosongkan Antrean
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-1">
                      {queuedFiles.map((item) => (
                        <div
                          key={item.id}
                          className="p-2 rounded-xl bg-surface-container-lowest border border-border-subtle flex items-center gap-2.5"
                        >
                          <img
                            src={item.previewUrl}
                            alt={item.title}
                            className="w-14 h-12 rounded-lg object-cover flex-shrink-0 bg-surface-container-high"
                          />
                          <input
                            type="text"
                            value={item.title}
                            onChange={(e) => {
                              const val = e.target.value;
                              setQueuedFiles((prev) =>
                                prev.map((q) => (q.id === item.id ? { ...q, title: val } : q))
                              );
                            }}
                            placeholder="Judul foto..."
                            className="flex-1 min-w-0 px-2 py-1 bg-surface-container-low rounded-lg border border-border-subtle text-[11px] font-semibold"
                          />
                          <button
                            type="button"
                            disabled={savingPhoto}
                            onClick={() => handleRemoveQueuedFile(item.id)}
                            className="p-1 text-outline hover:text-error rounded"
                            title="Hapus dari antrean"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <input
                      type="text"
                      value={photoForm.title}
                      onChange={(e) => setPhotoForm({ ...photoForm, title: e.target.value })}
                      placeholder="Judul foto (jika memasukkan 1 foto via tautan URL di bawah)"
                      className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-border-subtle focus:outline-none focus:ring-2 focus:ring-kaltim-gold"
                    />
                    <input
                      type="text"
                      value={photoForm.imageUrl}
                      onChange={(e) => setPhotoForm({ ...photoForm, imageUrl: e.target.value })}
                      placeholder="Atau tempel tautan gambar https://... (bila tidak unggah file)"
                      className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-border-subtle focus:outline-none focus:ring-2 focus:ring-kaltim-gold text-xs"
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-heading font-bold text-on-surface">
                  Keterangan Singkat Kegiatan (Opsional, berlaku untuk foto yang diunggah)
                </label>
                <input
                  type="text"
                  value={photoForm.description}
                  onChange={(e) => setPhotoForm({ ...photoForm, description: e.target.value })}
                  placeholder="Contoh: Dokumentasi pengamatan serangan hama kelapa sawit bersama petani..."
                  className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-border-subtle focus:outline-none focus:ring-2 focus:ring-kaltim-gold"
                />
              </div>

              <div className="pt-2 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-secondary font-semibold">
                  {uploadProgress}
                </span>
                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    disabled={savingPhoto}
                    onClick={closePhotoModal}
                    className="px-4 py-2 bg-surface-container-low rounded-xl font-heading font-semibold disabled:opacity-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingPhoto}
                    className="inline-flex items-center gap-2 px-5 py-2 bg-primary hover:bg-secondary text-on-primary rounded-xl font-heading font-bold shadow-sm disabled:opacity-50"
                  >
                    {savingPhoto ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin text-kaltim-gold" />
                        <span>Menyimpan...</span>
                      </>
                    ) : (
                      <span>
                        {queuedFiles.length > 1
                          ? `Simpan ${queuedFiles.length} Foto`
                          : 'Simpan Foto'}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah Video */}
      {videoModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-surface-container-lowest max-w-lg w-full rounded-3xl p-6 sm:p-8 shadow-2xl border border-border-subtle max-h-[92vh] overflow-y-auto flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h2 className="text-lg font-heading font-extrabold text-primary">
                Tambah Video Edukasi
              </h2>
              <button
                type="button"
                disabled={savingVideo || uploadingVideo}
                onClick={() => setVideoModalOpen(false)}
                className="p-1.5 rounded-lg text-outline hover:text-primary transition-colors disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {videoModalError && (
              <div className="p-3 rounded-xl bg-badge-opt-bg text-badge-opt-text text-xs flex items-start gap-2 border border-red-200">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{videoModalError}</span>
              </div>
            )}

            <form onSubmit={handleAddVideoSubmit} className="flex flex-col gap-3 text-xs">
              <div className="flex flex-col gap-1">
                <label className="font-heading font-bold text-on-surface">Judul Video</label>
                <input
                  type="text"
                  required
                  value={videoForm.title}
                  onChange={(e) => setVideoForm({ ...videoForm, title: e.target.value })}
                  placeholder="Contoh: Video Bimbingan Teknis Agens Hayati..."
                  className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-border-subtle focus:outline-none focus:ring-2 focus:ring-kaltim-gold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="font-heading font-bold text-on-surface">
                    Kategori (Ketik Sendiri / Pilih)
                  </label>
                  <input
                    type="text"
                    required
                    list="video-category-suggestions"
                    value={videoForm.category}
                    onChange={(e) => setVideoForm({ ...videoForm, category: e.target.value })}
                    placeholder="Ketik kategori video..."
                    className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-border-subtle focus:outline-none focus:ring-2 focus:ring-kaltim-gold"
                  />
                  <datalist id="video-category-suggestions">
                    {videoCategorySuggestions.map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                  <div className="flex flex-wrap gap-1">
                    {videoCategorySuggestions.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setVideoForm({ ...videoForm, category: cat })}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-heading font-semibold transition-colors ${
                          videoForm.category.trim() === cat
                            ? 'bg-secondary text-on-secondary'
                            : 'bg-surface-container-low text-text-muted hover:bg-surface-container'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-heading font-bold text-on-surface">Durasi (MM:SS)</label>
                  <input
                    type="text"
                    value={videoForm.duration}
                    onChange={(e) => setVideoForm({ ...videoForm, duration: e.target.value })}
                    placeholder="08:42"
                    className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-border-subtle focus:outline-none focus:ring-2 focus:ring-kaltim-gold"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-heading font-bold text-on-surface">
                    Sumber Video (MP4 / MOV / YouTube)
                  </label>
                  <div>
                    <input
                      ref={videoFileInputRef}
                      type="file"
                      accept="video/mp4,video/quicktime,video/webm,video/ogg,.mp4,.mov,.webm,.ogg"
                      className="hidden"
                      onChange={handleVideoFileUpload}
                    />
                    <button
                      type="button"
                      disabled={uploadingVideo || savingVideo}
                      onClick={() => videoFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-secondary text-on-secondary rounded-lg font-heading font-bold text-xs hover:bg-primary transition-colors shadow-xs disabled:opacity-50"
                    >
                      {uploadingVideo ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin text-kaltim-gold" />
                          <span>Mengunggah Video...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5 text-kaltim-gold" />
                          <span>Unggah Video (MP4 / MOV)</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {videoForm.videoUrl.startsWith('data:') ? (
                  <div className="p-3 rounded-xl bg-badge-activity-bg text-badge-activity-text border border-secondary/30 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle className="w-4 h-4 flex-shrink-0" />
                      <span className="truncate font-semibold">
                        Video siap disimpan: {uploadedVideoLabel || 'Berkas video lokal'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUploadedVideoLabel('');
                        setVideoForm((prev) => ({ ...prev, videoUrl: '' }));
                      }}
                      className="text-[11px] font-heading font-bold text-error hover:underline flex-shrink-0"
                    >
                      Hapus
                    </button>
                  </div>
                ) : (
                  <input
                    type="text"
                    value={videoForm.videoUrl}
                    onChange={(e) => setVideoForm({ ...videoForm, videoUrl: e.target.value })}
                    placeholder="https://www.youtube.com/watch?v=... atau unggah MP4 / MOV di atas"
                    className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-border-subtle focus:outline-none focus:ring-2 focus:ring-kaltim-gold text-xs"
                  />
                )}
                <span className="text-[11px] text-text-muted">
                  Mendukung unggah langsung format .MP4, .MOV, .WEBM, .OGG (maks. 50 MB) atau tautan YouTube.
                </span>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-heading font-bold text-on-surface">Thumbnail Gambar Video</label>
                  <div>
                    <input
                      ref={videoThumbInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          try {
                            const compressed = await processImageFile(file, 1200, 0.85);
                            setVideoForm({ ...videoForm, thumbnailUrl: compressed });
                          } catch (err) {
                            setVideoModalError('Gagal memproses thumbnail: ' + String(err));
                          }
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => videoThumbInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-secondary text-on-secondary rounded-lg font-heading font-bold text-xs hover:bg-primary transition-colors shadow-xs"
                    >
                      <Upload className="w-3.5 h-3.5 text-kaltim-gold" />
                      <span>Unggah Thumbnail</span>
                    </button>
                  </div>
                </div>

                {videoForm.thumbnailUrl && (
                  <div className="w-full h-28 rounded-xl overflow-hidden bg-surface-container-high border border-border-subtle relative my-1">
                    <img
                      src={videoForm.thumbnailUrl}
                      alt="Pratinjau Thumbnail Video"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <input
                  type="text"
                  required
                  value={videoForm.thumbnailUrl}
                  onChange={(e) => setVideoForm({ ...videoForm, thumbnailUrl: e.target.value })}
                  placeholder="https://... atau klik tombol Unggah Thumbnail di atas"
                  className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-border-subtle focus:outline-none focus:ring-2 focus:ring-kaltim-gold text-xs"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-heading font-bold text-on-surface">Deskripsi Singkat</label>
                <textarea
                  rows={2}
                  required
                  value={videoForm.description}
                  onChange={(e) => setVideoForm({ ...videoForm, description: e.target.value })}
                  placeholder="Rangkuman isi materi video..."
                  className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-border-subtle focus:outline-none focus:ring-2 focus:ring-kaltim-gold"
                />
              </div>

              <div className="pt-2 border-t border-border-subtle flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={savingVideo || uploadingVideo}
                  onClick={() => setVideoModalOpen(false)}
                  className="px-4 py-2 bg-surface-container-low rounded-xl font-heading font-semibold disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingVideo || uploadingVideo}
                  className="inline-flex items-center gap-2 px-5 py-2 bg-primary hover:bg-secondary text-on-primary rounded-xl font-heading font-bold shadow-sm disabled:opacity-50"
                >
                  {savingVideo ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-kaltim-gold" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <span>Simpan Video</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
