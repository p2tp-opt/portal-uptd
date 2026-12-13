import React, { useEffect, useState, useRef } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  X,
  Search,
  FileText,
  Upload,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import { Publication } from '../../types/content';
import { contentRepository, uploadPublicationFile } from '../../services/contentRepository';
import { formatDateWITA } from '../../utils/date';
import { toSafeExternalUrl } from '../../utils/mediaUrl';

const ALLOWED_DATA_DOC_REGEX =
  /^data:application\/(pdf|msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document);base64,/i;

function isRealDocumentUrl(url?: string): boolean {
  if (!url) return false;
  return Boolean(toSafeExternalUrl(url) || ALLOWED_DATA_DOC_REGEX.test(url));
}

export const AdminPublicationPage: React.FC = () => {
  const [publications, setPublications] = useState<Publication[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pageError, setPageError] = useState('');
  const [pageSuccess, setPageSuccess] = useState('');

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalError, setModalError] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const docFileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Regulasi & SOP',
    documentUrl: '',
    fileSize: '',
    fileType: 'PDF',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await contentRepository.listPublications();
      setPublications(data);
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Gagal memuat daftar dokumen.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenAdd = () => {
    setEditingId(null);
    setModalError('');
    setUploadedFileName('');
    setFormData({
      title: '',
      description: '',
      category: 'Regulasi & SOP',
      documentUrl: '',
      fileSize: '',
      fileType: 'PDF',
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (item: Publication) => {
    setEditingId(item.id);
    setModalError('');
    setUploadedFileName(
      item.documentUrl?.startsWith('data:') ? `${item.title}.${(item.fileType || 'pdf').toLowerCase()}` : ''
    );
    setFormData({
      title: item.title,
      description: item.description,
      category: item.category,
      documentUrl: item.documentUrl === '#' ? '' : item.documentUrl || '',
      fileSize: item.fileSize || '',
      fileType: item.fileType || 'PDF',
    });
    setModalOpen(true);
  };

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Hapus dokumen "${title}"?`)) return;
    setPageError('');
    try {
      await contentRepository.deletePublication(id);
      setPageSuccess(`Dokumen "${title}" berhasil dihapus.`);
      setTimeout(() => setPageSuccess(''), 4000);
      await loadData();
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Gagal menghapus dokumen.');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setModalError('');
    setUploading(true);
    try {
      const uploaded = await uploadPublicationFile(file);
      setUploadedFileName(file.name);
      setFormData((prev) => ({
        ...prev,
        documentUrl: uploaded.url,
        fileSize: uploaded.size,
        fileType: uploaded.fileType,
        title: prev.title.trim() ? prev.title : file.name.replace(/\.[^/.]+$/, ''),
      }));
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Gagal membaca atau mengunggah berkas.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    setPageError('');

    const trimmedTitle = formData.title.trim();
    const trimmedDesc = formData.description.trim();
    const trimmedUrl = formData.documentUrl.trim();

    if (!trimmedTitle || !trimmedDesc) {
      setModalError('Judul dokumen dan deskripsi singkat wajib diisi.');
      return;
    }

    if (!trimmedUrl) {
      setModalError(
        'Silakan unggah berkas PDF/DOCX dari komputer atau masukkan tautan URL dokumen (https://...) terlebih dahulu.'
      );
      return;
    }

    if (trimmedUrl !== '#' && !isRealDocumentUrl(trimmedUrl)) {
      setModalError(
        'Tautan dokumen tidak valid. Gunakan unggahan file PDF/DOC/DOCX atau tautan URL yang diawali https://'
      );
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await contentRepository.updatePublication(editingId, {
          title: trimmedTitle,
          description: trimmedDesc,
          category: formData.category,
          documentUrl: trimmedUrl,
          fileSize: formData.fileSize.trim() || 'Dokumen Resmi',
          fileType: formData.fileType || 'PDF',
        });
      } else {
        await contentRepository.createPublication({
          title: trimmedTitle,
          description: trimmedDesc,
          category: formData.category,
          documentUrl: trimmedUrl,
          fileSize: formData.fileSize.trim() || 'Dokumen Resmi',
          fileType: formData.fileType || 'PDF',
          publishedAt: new Date().toISOString(),
          status: 'published',
        });
      }

      setModalOpen(false);
      setPageSuccess(
        editingId
          ? `Dokumen "${trimmedTitle}" berhasil diperbarui dan tersimpan.`
          : `Dokumen "${trimmedTitle}" berhasil ditambahkan dan tersimpan.`
      );
      setTimeout(() => setPageSuccess(''), 5000);
      await loadData();
    } catch (err) {
      setModalError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan dokumen. Periksa koneksi dan izin akun operator Anda.'
      );
    } finally {
      setSaving(false);
    }
  };

  const filtered = publications.filter(
    (p) =>
      p.title.toLowerCase().includes(query.toLowerCase()) ||
      p.category.toLowerCase().includes(query.toLowerCase())
  );

  const isInlineUploaded = formData.documentUrl.startsWith('data:');

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-extrabold text-primary">
            Kelola Dokumen Publikasi &amp; SOP
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Unggah dan perbarui buku saku panduan petani, modul bimtek, dan SOP perbanyakan agens hayati.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary hover:bg-secondary text-on-primary font-heading text-xs font-bold rounded-xl transition-all shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Dokumen SOP</span>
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

      <div className="relative max-w-sm">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari dokumen publikasi..."
          className="w-full pl-9 pr-3 py-2 text-xs bg-surface-container-lowest border border-border-subtle rounded-xl focus:outline-none focus:ring-2 focus:ring-kaltim-gold"
        />
        <Search className="w-4 h-4 text-outline absolute left-3 top-2.5 pointer-events-none" />
      </div>

      {/* Tabel Publikasi */}
      <div className="bg-surface-container-lowest rounded-2xl border border-border-subtle shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-text-muted">Memuat publikasi...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-text-muted">Belum ada dokumen publikasi.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-container-low text-text-muted font-heading font-bold border-b border-border-subtle">
                <tr>
                  <th className="p-4">Nama Dokumen</th>
                  <th className="p-4">Kategori</th>
                  <th className="p-4">Format / Ukuran</th>
                  <th className="p-4">Berkas</th>
                  <th className="p-4">Tanggal Unggah</th>
                  <th className="p-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filtered.map((item) => {
                  const docUrl = item.documentUrl || '';
                  const hasFile = isRealDocumentUrl(docUrl);
                  return (
                    <tr key={item.id} className="hover:bg-surface-container-low/50 transition-colors">
                      <td className="p-4 max-w-xs sm:max-w-md">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-error/10 text-error flex items-center justify-center flex-shrink-0">
                            <FileText className="w-5 h-5" />
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="font-heading font-bold text-primary truncate">
                              {item.title}
                            </span>
                            <span className="text-[11px] text-text-muted line-clamp-1">
                              {item.description}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="bg-surface-container-low text-secondary font-bold text-[10px] px-2.5 py-0.5 rounded-full whitespace-nowrap">
                          {item.category}
                        </span>
                      </td>
                      <td className="p-4 text-text-muted whitespace-nowrap">
                        {item.fileType || 'PDF'} • {item.fileSize || 'Resmi'}
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        {hasFile ? (
                          <a
                            href={docUrl}
                            target={docUrl.startsWith('http') ? '_blank' : undefined}
                            rel={docUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
                            download={
                              docUrl.startsWith('data:')
                                ? `${item.slug}.${(item.fileType || 'pdf').toLowerCase()}`
                                : undefined
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-badge-activity-bg text-badge-activity-text font-heading font-bold text-[10px] hover:underline"
                          >
                            <span>Tersedia</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-gold-light text-tertiary-container font-heading font-bold text-[10px]">
                            Contoh
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-text-muted whitespace-nowrap">
                        {formatDateWITA(item.publishedAt)}
                      </td>
                      <td className="p-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 rounded-lg bg-surface-container-low text-primary hover:bg-secondary hover:text-on-secondary transition-colors"
                            title="Edit dokumen"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id, item.title)}
                            className="p-1.5 rounded-lg bg-surface-container-low text-error hover:bg-error hover:text-white transition-colors"
                            title="Hapus dokumen"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Form Tambah/Edit */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-surface-container-lowest max-w-xl w-full rounded-3xl p-6 sm:p-8 shadow-2xl border border-border-subtle max-h-[90vh] overflow-y-auto flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h2 className="text-lg font-heading font-extrabold text-primary">
                {editingId ? 'Edit Dokumen Publikasi' : 'Tambah Dokumen SOP Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                className="p-1.5 rounded-lg text-outline hover:text-primary transition-colors disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalError && (
              <div className="p-3.5 rounded-xl bg-badge-opt-bg text-badge-opt-text text-xs flex items-start gap-2 border border-red-200">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-xs">
              <div className="flex flex-col gap-1.5">
                <label className="font-heading font-bold text-on-surface">Judul Dokumen</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Contoh: SOP Perbanyakan Jamur Trichoderma sp..."
                  className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-border-subtle focus:outline-none focus:ring-2 focus:ring-kaltim-gold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="font-heading font-bold text-on-surface">Kategori</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-border-subtle focus:outline-none focus:ring-2 focus:ring-kaltim-gold"
                  >
                    <option value="Buku Saku Teknis">Buku Saku Teknis</option>
                    <option value="Pedoman Teknis">Pedoman Teknis</option>
                    <option value="Regulasi & SOP">Regulasi &amp; SOP</option>
                    <option value="Modul Pelatihan">Modul Pelatihan</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-heading font-bold text-on-surface">Ukuran Berkas</label>
                  <input
                    type="text"
                    value={formData.fileSize}
                    onChange={(e) => setFormData({ ...formData, fileSize: e.target.value })}
                    placeholder="Otomatis terisi saat unggah (mis. 1.2 MB)"
                    className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-border-subtle focus:outline-none focus:ring-2 focus:ring-kaltim-gold"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-heading font-bold text-on-surface">
                    Berkas Dokumen / SOP (PDF / DOC / DOCX)
                  </label>
                  <div>
                    <input
                      ref={docFileInputRef}
                      type="file"
                      accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                    <button
                      type="button"
                      disabled={uploading || saving}
                      onClick={() => docFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-secondary text-on-secondary rounded-lg font-heading font-bold text-xs hover:bg-primary transition-colors shadow-xs disabled:opacity-50"
                    >
                      {uploading ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin text-kaltim-gold" />
                          <span>Memproses Berkas...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5 text-kaltim-gold" />
                          <span>Unggah PDF / DOCX</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {isInlineUploaded ? (
                  <div className="p-3 rounded-xl bg-badge-activity-bg text-badge-activity-text border border-secondary/30 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle className="w-4 h-4 flex-shrink-0" />
                      <span className="truncate font-semibold">
                        Berkas siap disimpan: {uploadedFileName || `${formData.fileType} (${formData.fileSize})`}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUploadedFileName('');
                        setFormData((prev) => ({ ...prev, documentUrl: '', fileSize: '' }));
                      }}
                      className="text-[11px] font-heading font-bold text-error hover:underline flex-shrink-0"
                    >
                      Hapus Berkas
                    </button>
                  </div>
                ) : (
                  <input
                    type="text"
                    value={formData.documentUrl}
                    onChange={(e) => setFormData({ ...formData, documentUrl: e.target.value })}
                    placeholder="Klik tombol Unggah PDF / DOCX di atas, atau tempel tautan https://..."
                    className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-border-subtle focus:outline-none focus:ring-2 focus:ring-kaltim-gold text-xs"
                  />
                )}
                <span className="text-[11px] text-text-muted">
                  Catatan: Unggahan file langsung dibatasi hingga 3 MB (atau bebas ukuran jika memakai tautan Google Drive / cloud `https://`).
                </span>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-heading font-bold text-on-surface">Deskripsi Singkat Isi Dokumen</label>
                <textarea
                  rows={3}
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Ringkasan tentang isi dan manfaat pedoman/SOP ini..."
                  className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-border-subtle focus:outline-none focus:ring-2 focus:ring-kaltim-gold"
                />
              </div>

              <div className="pt-3 border-t border-border-subtle flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 bg-surface-container-low text-on-surface rounded-xl font-heading font-semibold hover:bg-surface-container disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="inline-flex items-center gap-2 px-5 py-2 bg-primary hover:bg-secondary text-on-primary rounded-xl font-heading font-bold shadow-sm disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-kaltim-gold" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <span>Simpan Dokumen</span>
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
