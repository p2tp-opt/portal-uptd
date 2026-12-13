# CHANGELOG

Semua perubahan penting pada proyek **Website UPTD Pengembangan Perlindungan Tanaman Perkebunan** dicatat di sini.

Format mengikuti [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/) dan versi mengikuti [Semantic Versioning](https://semver.org/lang/id/). Selama belum rilis publik, versi berada di `0.x`.

## Aturan Pencatatan

- Setiap perubahan yang memengaruhi perilaku, tampilan, struktur data, konfigurasi, atau keamanan **wajib** dicatat pada commit yang sama.
- Tulis di bagian `[Belum Dirilis]`; pindahkan ke nomor versi saat rilis.
- Gunakan kategori: `Ditambahkan`, `Diubah`, `Diperbaiki`, `Dihapus`, `Keamanan`, `Dokumentasi`.
- Satu baris per perubahan, kalimat singkat, bahasa Indonesia, tanpa rahasia atau data pribadi.
- Tanggal format `TAHUN-BULAN-HARI`.
- Perubahan yang menambah, menghapus, atau mengganti data placeholder juga dicatat.
- AI agent tidak boleh menghapus entri lama atau menulis ulang riwayat.

---

## [Belum Dirilis]

### Ditambahkan
- Menambahkan fitur **Bingkai Sejarah Kepemimpinan Kepala UPTD P2TP** di CMS `/admin/pengaturan` (tab **5. Sejarah Kepala UPTD**) dan halaman publik `/profil` (`AdminSettingsPage.tsx`, `ProfilePage.tsx`, `LeaderFrameCard.tsx`, `defaultProfileDetail.ts`, `content.ts`): admin dapat mengunggah foto Kepala UPTD terdahulu maupun saat ini ke dalam 3 gaya bingkai resmi (*Bingkai Emas Klasik*, *Bingkai Formal Instansi*, *Bingkai Modern Bersih*), mengisi nama/gelar, periode jabatan, catatan sejarah, mengatur urutan posisi jabatan dari yang paling terdahulu (dropdown posisi langsung, *drag-and-drop*, tombol naik/turun, dan tombol urutkan otomatis berdasarkan tahun awal jabatan), serta menampilkan galeri bingkai dengan lightbox detail.
- Menambahkan dukungan format video `.mov` (`video/quicktime`) selain `.mp4`/`.webm`/`.ogg` dan input kategori video bebas (bisa diketik sendiri maupun dipilih dari saran kategori) di galeri CMS (`/admin/galeri`), halaman publik (`/galeri`), dan seksi video beranda (`AdminGalleryPage.tsx`, `mediaUrl.ts`, `contentRepository.ts`, `GalleryPage.tsx`, `VideoSection.tsx`), lengkap dengan unggah langsung ke Supabase Storage hingga 50 MB dan tautan buka/unduh video.
- Menambahkan fitur **Folder / Album Foto** dan unggah banyak foto sekaligus pada galeri CMS (`/admin/galeri`) dan halaman publik (`/galeri`) (`AdminGalleryPage.tsx`, `GalleryPage.tsx`, `contentRepository.ts`, `fileUpload.ts`, `content.ts`, `supabase/migrations/20261213_add_photo_folder.sql`): mendukung pemilihan banyak foto sekaligus, pemilihan 1 folder langsung dari komputer (`webkitdirectory`), kompresi otomatis ke Supabase Storage bucket `gallery`, pengelompokan album/folder, dan navigasi *Sebelumnya/Berikutnya* di lightbox foto.
- Menambahkan pengaturan tema warna website (6 preset palet warna + color picker kustom dengan penyesuaian kontras otomatis berbasis CSS variables) dan pilihan corak/vektor latar SVG (`Daun & Flora Tropis`, `Ornamen Dayak Kaltim`, `Ornamen Mega Mendung`, `Kontur Peta Lahan`, `Kisi Lab Hayati`, `Geometris Titik & Garis`, serta fitur upload file vektor `.svg`/`.png`/`.webp` dengan sanitasi aman) lengkap dengan pratinjau langsung pada menu CMS `/admin/tampilan` (`ThemeCustomizerPanel.tsx`, `PatternOverlay.tsx`, `src/utils/theme.ts`).

### Diperbaiki
- Menambahkan kategori filter `Modul Pelatihan` pada halaman publik `/publikasi` (`PublicationPage.tsx`) agar selaras dengan opsi kategori di CMS `/admin/publikasi`, serta merapikan teks petunjuk unggah berkas di `AdminPublicationPage.tsx`.
- Memperbaiki unggah dan simpan dokumen SOP di CMS `/admin/publikasi` (`AdminPublicationPage.tsx`, `contentRepository.ts`, `PublicationPage.tsx`, `AgendaPublicationSection.tsx`, `documentDownload.ts`): menambahkan dukungan unggah ke Supabase Storage bucket `publications` dengan fallback inline hingga 15 MB (3 MB offline), konversi Blob download agar unduhan PDF/DOC/DOCX > 2 MB lancar di Chromium, deskripsi opsional, menghentikan fallback diam-diam saat write Supabase/LocalStorage gagal sehingga error RLS atau ukuran berkas tampil jelas, serta mendukung konversi edit item contoh ke Supabase.
- Memperbaiki embed video YouTube di beranda dan galeri melalui helper `src/utils/mediaUrl.ts` (`youtube-nocookie.com/embed/...`), validasi skema URL aman, atribut `sandbox`/`referrerPolicy`, serta dukungan `Escape` dan `role="dialog"` pada modal video.
- Memperbaiki penyaringan `query` dan `offset` pada `SupabaseContentRepository.listNews` dan `listPublications`, pembaruan `slug` saat judul berita diubah, serta query `getAgendaById`, `getPublicationBySlug`, dan `listVideos`.
- Memperbaiki kontras teks gradien hero (`to-tertiary-fixed`), aksesibilitas tombol indikator slider (hapus `aria-hidden="true"` pada pembungkus tombol dan tambah `aria-current`), serta menambahkan token warna Tailwind yang belum terdefinisi (`primary-fixed`, `on-secondary`, `secondary-container`, `error-container`, `shadow-xs`).
- Memastikan footer selalu menampilkan simbol `©` dan tahun dinamis, menyamakan nomor telepon fallback, mengganti kartu klaim unverified di `QuickStats` dengan ringkasan layanan non-angka, menambahkan badge `Contoh` pada widget Peringatan Dini OPT, serta menambahkan atribut `width`/`height` pada gambar.

### Keamanan
- Menghapus kredensial operator hardcoded dari kode frontend (`AuthProvider.tsx` dan `AdminLoginPage.tsx`) dan memigrasikan login panel operator ke `supabase.auth.signInWithPassword`.
- Menambahkan migrasi SQL `supabase/migrations/20261207_secure_rls_and_auth.sql` untuk membatasi kebijakan RLS publik hanya baca dan penulisan hanya oleh `admin_users` terautentikasi.

### Ditambahkan
- Panel Admin & CMS Khusus Operator (`/admin/login` & `/admin/*`):
  - Autentikasi dan sesi operator dengan proteksi rute `AdminGuard`.
  - Dashboard ringkasan metrik konten & status verifikasi data resmi.
  - CRUD Berita & Artikel: form tambah, modal edit, dan hapus dengan preview cover.
  - CRUD Agenda Kegiatan Lapangan: form tambah, ubah status (akan datang/selesai), dan hapus.
  - CRUD Publikasi & SOP: form tambah nama dokumen, kategori, ukuran, tipe, dan link berkas.
  - CRUD Galeri Dokumentasi Foto (dengan input alt text ramah tunanetra) & Video Edukasi.
  - Pengaturan Profil & Kontak: form pengubahan nama instansi, alamat, nomor telepon/hotline, email, jam layanan, dan sakelar status verifikasi.
- Peningkatan `ContentRepository` dengan `LocalStorageContentRepository` yang mendukung persistensi interaktif langsung di browser dan siap dialihkan ke Supabase PostgreSQL pada tahap database.
- Tautan pintas `Login Operator` di bagian copyright footer website publik.
- Inisialisasi React + Vite + TypeScript + Tailwind CSS + React Router DOM + Lucide React.
- Konfigurasi Tailwind dengan sistem token warna Kaltim dan tipografi Plus Jakarta Sans & Inter.
- Lapisan abstraksi data `ContentRepository` dan `StaticContentRepository` di `src/services/contentRepository.ts`.
- Definisi tipe data komprehensif di `src/types/content.ts`.
- Data contoh statis aman di `src/data/mockData.ts` dengan penanda `isSample: true` dan placeholder bertanda.
- Layout global: `Header` (tanggal dinamis WITA), `Navbar` (menu responsif + keyboard accessible mobile drawer), dan `Footer`.
- Halaman Beranda lengkap: `HeroSlider` (aksesibilitas slider, jeda/putar), `QuickStats`, `WelcomeSection`, `FeaturedServices`, `NewsSection`, `AgendaPublicationSection`, `Sidebar`, `GallerySection`, `VideoSection`, dan `CtaBanner`.
- Halaman publik lainnya: Profil, Layanan, Berita (daftar & detail), Agenda (daftar & detail), Publikasi (daftar & detail), Galeri, Kontak, dan 404 Not Found.
- File konfigurasi hosting Cloudflare Pages: `public/_redirects` dan `public/_headers`.

---

## [0.0.1] — 2026-11-11

### Dokumentasi
- Menambahkan `AGENTS.md`: aturan kerja AI agent (Antigravity Desktop dan OpenCode Desktop), lingkup Tahap 1, larangan, perintah, dan gerbang kualitas.
- Menambahkan `DESIGN.md`: token warna, tipografi, spasi, layout, komponen, dan keputusan selisih antara mock `code.html` dan PRD.
- Menambahkan `SCHEMA.md`: tipe TypeScript, antarmuka repository, rancangan tabel/RLS/storage Supabase (draft, belum dijalankan).
- Menambahkan `SECURITY.md`: aturan rahasia, XSS, embed, header Cloudflare, dependensi, aturan AI agent, dan daftar periksa rilis.
- Menambahkan `CHANGELOG.md`.

### Keamanan
- Menetapkan larangan menyimpan rahasia di frontend dan keharusan RLS pada Tahap 2.
- Menetapkan bahwa data resmi (alamat, kontak, nama pejabat, logo) tidak boleh dikarang.

### Catatan
- Tidak ada proyek Supabase yang dibuat dan tidak ada kode aplikasi yang ditulis pada versi ini.

---

## Pertanyaan Terbuka (dari PRD bagian 18)

- [ ] Nama resmi UPTD yang ditampilkan persis
- [ ] Sumber file logo resmi Pemprov Kaltim
- [ ] Alamat, telepon, email, dan media sosial resmi
- [ ] Domain/subdomain pemerintah yang dipakai
- [ ] Jenis layanan yang tampil saat peluncuran
- [ ] Penanggung jawab persetujuan konten dan keamanan
