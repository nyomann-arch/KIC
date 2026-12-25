# Dokumen Kebutuhan Produk (PRD) — KIC

**Nama Produk:** KIC — Kertas Kerja Internal Control  
**Versi dokumen:** 1.3
**Versi target:** MVP v1.0.0  
**Jenis Produk:** Web aplikasi alat bantu pribadi (*single-user*) untuk auditor cabang  
**Arsitektur:** Next.js (App Router) + Supabase (PostgreSQL & Auth) + Tailwind CSS + Recharts + Print-to-PDF  
**Identitas Visual:** Atelier Ledger — alabaster, plum, editorial, dan asimetris  
**Target Infrastruktur:** Gratis / Rp 0 per bulan (**Vercel Hobby** region `sin1` + **Supabase Free Tier** region `ap-southeast-1`)

---

## 1. Ringkasan Produk

**KIC (Kertas Kerja Internal Control)** adalah web aplikasi *single-user* yang dirancang khusus untuk mempermudah pekerjaan harian **1 orang auditor di 1 cabang kantor**. Aplikasi ini menggantikan proses manual yang rawan error pada file Excel `Kertas Kerja Pemeriksaan_v04 Agt 2026_contoh.xlsx` (11 sheet, 11 Pivot Table, makro VBA, dan 3 link eksternal), tanpa perlu terhubung ke workflow kantor pusat.

Hasil akhirnya tetap kompatibel 100% dengan format kantor melalui dua output dari satu sumber data:
1. **Print-to-PDF** (`KIC_Konfirmasi_{kodeCabang}_{periode}.pdf`) — 9 kolom berita acara konfirmasi.
2. **Export `.xlsx`** (`KIC_KKP_DETAIL_{kodeCabang}_{periode}.xlsx`) — 35 kolom resmi sheet `KKP DETAIL`.

---

## 2. Pengguna & Gerbang Akses

Hanya ada **1 pengguna** (sang auditor cabang). Akun dibuat secara manual di dashboard Supabase.

- Pengunjung yang belum login selalu diarahkan ke **`/login`** (1 *centered card*: Email, Password, tombol Masuk).
- Setelah login, jika `auditor_profile` belum terisi → arahkan ke `/settings` (1× setup). Jika sudah terisi → langsung masuk ke **`/kkp`**.

---

## 3. Ruang Lingkup MVP v1.0.0

### 3.1 Termasuk dalam Scope (4 Halaman Utama)
1. **`/kkp` — Kertas Kerja (Input Cepat):** Checklist bulanan lintas periode, tombol **Buat Draf Bulan Ini**, **Tandai Nihil massal**, dan *drawer* form temuan 1× ketik.
2. **`/dashboard` — Dashboard Cabang:** Rasio status (`Nihil / N/A / Open / Closed`), jumlah temuan per *Maker*/Unit cabang, dan daftar prioritas **Tindak Lanjut Temuan `Open`** lintas bulan.
3. **`/print/konfirmasi` — Konfirmasi PDF & Export `.xlsx`:** Pratinjau cetak A4 Landscape 9 kolom (`A1:I37`) + tombol download `.xlsx` 35 kolom + modul **Upload Sampel ER**.
4. **`/settings` — Profil Cabang & Kamus:** Edit profil default cabang (`NIK BIC`, `kode_cabang`, `nama_cabang`, `area`, `default_bosm`, `default_bm`, `default_ricm`), kelola pegawai lokal cabang, kamus lookup, dan tombol **Download Backup JSON**.

### 3.2 Di Luar Scope MVP v1.0.0
- Multi-user, login *Auditee*, approval *RICM*, dan skoring/diskon faktor nasional.
- Sheet `COMMON ISSUE` dan aturan penguncian kolom `FOP` (hanya ada di `COMMON ISSUE`, bukan di `KKP DETAIL`).
- Upload file foto bukti temuan ke cloud (cukup field teks opsional `link_bukti`).
- Seeding 15.679 pegawai nasional (hanya ±13 pegawai cabang aktif; pegawai baru bisa ditambah manual di `/settings`).
- *Keep-alive* GitHub Actions (diatur mandiri oleh pemilik proyek).

### 3.3 Arah Desain Stitch

Gunakan `03-design-systems.md` sebagai spesifikasi visual kanonis dan lima prototipe HTML Stitch sebagai referensi komposisi serta isi layar. Pertahankan karakter hangat seperti kertas arsip, aksen plum, ritme asimetris, ruang kosong yang lega, dan laci inspektor untuk detail temuan. Identitas merek memakai mark dokumen/check KIC berwarna plum yang dilampirkan pengguna; jangan membuat logo bank atau ornamen yang menyerupainya.

Shell aplikasi mempertahankan empat tujuan navigasi dan pemilih periode yang konsisten. Untuk implementasi, ikuti keputusan layout pada Design System; prototipe yang masih menampilkan rail/sidebar kiri adalah referensi konten dan hierarki menu, bukan ketentuan untuk menyalin sidebar permanen. Pada layar sempit, navigasi menjadi menu laci dan tabel menjadi daftar baris yang mudah dipindai.

### 3.4 Komposisi Layar Referensi

- **Masuk auditor:** satu kartu login sederhana pada latar hangat, mark KIC, label akses auditor tunggal, email, kata sandi dengan toggle tampil/sembunyi, pesan error generik, dan tombol masuk. Tidak ada pendaftaran atau tautan lupa kata sandi.
- **Kertas kerja:** judul dan aksi utama di bagian atas; ringkasan periode, filter status, pencarian, seleksi massal, lalu tabel padat berisi kode, sub-proses/risk name, maker, sampel/temuan, status, dan aksi inspeksi. Laci inspektor menangani input terperinci.
- **Dashboard:** fokus tindak lanjut dan sinyal aging didahulukan; rasio status, temuan per Maker/Unit, dan daftar Open lintas bulan disusun dalam kelompok dengan bobot asimetris, bukan kisi KPI seragam.
- **Konfirmasi & export:** dua aksi output resmi dan impor Sampel ER mendahului pratinjau dokumen; pratinjau menampilkan metadata, tabel 9 kolom, keadaan NIHIL, dan blok tanda tangan. Tampilan layar boleh berwarna, tetapi cetakan mengikuti aturan A4 pada Design System.
- **Profil & kamus:** backup JSON dan profil default cabang menjadi bagian pembuka; tab pegawai lokal, kamus kontrol, dan kamus lookup tetap berupa data padat yang mudah dipindai.

Semua contoh data pada prototipe hanya ilustrasi. Jangan menyalin identitas, temuan, atau nomor kartu contoh ke seed maupun data produksi. Perubahan visual tidak mengubah mapping export, perilaku validasi, privasi, atau batas arsitektur single-user.

---

## 4. Alur Kerja 6 Langkah (Single-User)

1. **Setup Profil & Master (1× di awal):** Auditor memeriksa profil default cabang dan daftar 13 pegawai lokal di `/settings`.
2. **Impor Sampel ER (Opsional per periode):** Unggah file Excel/CSV `Sampel ER` nasional. Parsing dilakukan di **browser** (*client-side*): hanya baris milik `kode_cabang` auditor (mis. 16 baris cabang `711`) yang disimpan ke Supabase. Kode `ER0001` otomatis dinormalisasi ke `ER00001`. Tidak menimpa data manual auditor; hanya menampilkan *badge* referensi (`ER Alert: X temuan | Y transaksi`).
3. **Catat Temuan Cepat di `/kkp`:**
   - Klik **Buat Draf Bulan Ini** untuk menduplikasi pasangan `(kode_kontrol, nik_maker)` bulan lalu dengan status `Nihil`.
   - Gunakan **Tandai Nihil massal** untuk ±72% pemeriksaan yang aman.
   - Isi detail panjang hanya pada baris yang memiliki temuan (`Open`/`Closed`). *Dropdown* `KODE → RISK NAME` berjalan berjenjang; input `NOMOR KARTU` muncul kontekstual bila kontrol bertipe `Kartu`.
4. **Konfirmasi & Cetak PDF (`/print/konfirmasi`):** Auditor sendiri menginput tanggapan *Auditee* hasil *exit meeting* di form yang sama, lalu klik **Cetak / Simpan PDF** (`window.print()`).
5. **Tindak Lanjut & Monitoring (`/dashboard`):** Auditor memperbarui status (`Open` ↔ `Closed`) dan memantau *aging* temuan `Open` dari bulan-bulan sebelumnya.
6. **Export `.xlsx` ke Kantor:** Klik **Download KKP `.xlsx`** berformat 35 kolom `KKP DETAIL` untuk dikirim ke RICM / SharePoint kantor.

---

## 5. Aturan Validasi Bisnis

- **`tanggal_closed >= tanggal_periksa`** (mencegah bug durasi `-18 hari` di Excel asli).
- Jika `status = 'Closed'`, maka **`tanggal_closed` wajib diisi**.
- Jika `status = 'N/A'`, maka `realisasi_sample = 0` dan `jumlah_temuan = 0`.
- Jika `status IN ('Open', 'Closed')`, `pokok_temuan` wajib minimal **8 karakter** (agar cocok dengan rumus Excel kantor `LEN(R)>7`).
- Tidak boleh memasang constraint `UNIQUE(periode_bulan, kode_kontrol)` di DB karena satu kode kontrol dapat diperiksa untuk beberapa *Maker* berbeda dalam satu bulan.

---

## 6. Mapping Tepat 35 Kolom Export `.xlsx` (`KKP DETAIL`, `A`–`AI`)

| Kol | Header Asli (`KKP DETAIL`) | Format Excel | Sumber Field / Aturan |
| :---: | :--- | :--- | :--- |
| **A** | `KODE` | `@` | `kode_kontrol` |
| **B** | `CAKUPAN` | `@` | `cakupan` |
| **C** | `PROSES` | `@` | `proses` |
| **D** | `SUB-PROSES\n(Kontrol Standar)` | `General` | `sub_proses` |
| **E** | `TANGGAL PERIKSA (DD/MM/YY)` | `dd mmm yy` | `tanggal_periksa` (`Date.UTC`) |
| **F** | `NIK BIC\n(ANGKA)` | `General` | `Number(nik_bic)` |
| **G** | `NAMA BIC` | `General` | `nama_bic` |
| **H** | `KODE CABANG\n(ANGKA)` | `General` | `Number(kode_cabang)` |
| **I** | `NAMA CABANG` | `General` | `nama_cabang` (tanpa angka prefix) |
| **J** | `AREA` | `General` | `area` |
| **K** | `UNIT` | `General` | `unit` *(sumber `Kamus2!O:P`)* |
| **L** | `NIK MAKER\n(ANGKA)` | `General` | `Number(nik_maker)` |
| **M** | `NAMA MAKER` | `General` | `nama_maker ?? "Nik Tidak Diisi"` |
| **N** | `BOSM/OS/OO` | `General` | `bosm_os_oo` |
| **O** | `BM` | `General` | `bm.trim()` |
| **P** | `REALISASI SAMPLE\n(ANGKA)` | `_(* #,##0_);...` | `realisasi_sample` |
| **Q** | `JUMLAH TEMUAN` | `General` | `jumlah_temuan` |
| **R** | `POKOK TEMUAN\n(FREE TEXT)` | `General` | `status IN ('Nihil','N/A') ? 'NIHIL' : pokok_temuan` |
| **S** | `NOMOR KARTU` | `General` | `nomor_kartu ?? ''` |
| **T** | `CRITERIA (UNDERLYING)` | `General` | `criteria ?? ''` |
| **U** | `ANALISA PENYEBAB` | `General` | `analisa_penyebab ?? ''` |
| **V** | `USULAN PERBAIKAN\n(FREE TEXT)` | `General` | `usulan_perbaikan ?? ''` *(→ PDF Kolom G)* |
| **W** | `TANGGAPAN\n & AGREED ACTION` | `General` | `tanggapan_agreed_action ?? ''` *(→ PDF Kolom F)* |
| **X** | `TARGET DATE IMPROVEMENT (DD/MM/YY)` | `dd mmm yy` | `target_date` (`Date.UTC`) |
| **Y** | `STATUS IMPROVEMENT\n(OPEN/CLOSED)` | `General` | `status` (`Nihil`/`N/A`/`Open`/`Closed`) |
| **Z** | `TANGGAL CLOSED (DD/MM/YY)` | `dd mmm yy` | `tanggal_closed` (`Date.UTC`) |
| **AA** | `KRITERIA TEMUAN\n(SIGNIFIKAN / CRITICAL / ADMINISTRATIF)` | `General` | `kriteria_temuan ?? ''` |
| **AB** | `DURASI / UMUR TEMUAN` | `General` | `durasi_hari` |
| **AC** | `KATEGORI` | `General` | `kategori` (`ER` / `Non ER`) |
| **AD** | `RISIKO` | `General` | `risiko ?? ''` |
| **AE** | `BULAN PERIKSA\n(DD/MM/YY)` | `[$-409]mmm-yy;@` | `periode_bulan` (tgl 1) |
| **AF** | `BANTU` | `General` | `bantu_flag` (`'Ada'` / `''`) |
| **AG** | `RISK NAME` | `General` | `risk_name ?? ''` (pertahankan `\n`) |
| **AH** | `Remaks` | `General` | `remarks ?? ''` |
| **AI** | `Chek Risk Name` | `General` | `chek_risk_name` (`kode || risk_name`) |

---

## 7. Milestone Pengembangan MVP (Eksekusi Berurutan — Terintegrasi dengan `04-database-roadmap.md`)

AI Agent wajib mengeksekusi milestone secara berurutan. Jangan lanjut ke milestone berikutnya sebelum *checklist* selesai dan `npm run build` lulus tanpa error.

- **Milestone 1 — Setup Proyek Next.js + Design Tokens + Keamanan Dasar**
  - **Tugas:** Inisialisasi Next.js (App Router, TypeScript), Tailwind CSS dengan token Atelier Ledger dari `03-design-systems.md`, identitas mark KIC, `robots.txt` (`Disallow: /`), meta `noindex, nofollow`, dan `vercel.json` (`{ "regions": ["sin1"] }`). Pasang `@supabase/ssr`, `@supabase/supabase-js`, `zod`, dan `lucide-react`.
  - **Selesai jika:** Struktur folder rapi, token dan identitas visual aktif, serta `npm run build` sukses.

- **Milestone 2 — Fondasi Supabase, Skema SQL, RLS & Seed Data Bersih**
  - **Tugas:**
    1. Setup proyek **Supabase Free Tier** region **`ap-southeast-1`** (Singapore), matikan *Allow new users to sign up*, dan buat 1 akun klien manual di dashboard Supabase.
    2. Jalankan SQL final dari `04-database-roadmap.md` di **Supabase SQL Editor** (8 tabel, view `v_kkp_export`, dan RLS terkunci ke `<UUID_AUDITOR>`).
    3. Buat script *seed* (`scripts/seed_from_excel.py`) yang membaca file Excel contoh → menghasilkan `seed.sql` bersih dengan **4 aturan wajib**:
       - **15 perbedaan `UNIT`** antara `Control Description` (`I`) vs `Kamus2!O:P`: wajib gunakan **`Kamus2!O:P`** sebagai *source of truth* (termasuk `SPV1019` → `SPV`).
       - **`SPV1019` absen di kamus risiko:** tambahkan 1 baris *fallback* `('SPV1019', 'Aktivitas Kas Teller & Kas Besar', 'Risk Name Lainnya')`.
       - **Pertahankan `\n` pada `Risk Name`:** 72 entri mengandung baris baru; jangan di-replace menjadi spasi.
       - **Trim teks profil:** bersihkan spasi berlebih seperti `BM = 'JIHAD '` di file contoh.
    4. *Seed* 125 kontrol, 370+1 *risk name*, 13 pegawai cabang lokal, dan 5 kategori lookup (`kriteria`, `risiko`, `penyebab`, `sub_penyebab`, `admin_simpel`).
  - **Selesai jika:** Seluruh tabel & view aktif di Supabase, RLS terkunci ke 1 UUID, dan master data ter-seed (±594 baris) tanpa anomali.

- **Milestone 3 — Gerbang Login, Middleware & Layout Aplikasi**
  - **Tugas:** Bangun `/login` (1 *centered card*: Email, Password, toggle mata, error generik), `middleware.ts` tipis (hanya `getUser()` + HTTP 307 redirect, tanpa query DB), serta `(app)/layout.tsx` dengan masthead dan navigasi 4 halaman sesuai `03-design-systems.md`, pemilih periode `YYYY-MM`, tombol Keluar, dan *provider* cache master data 1× (`staleTime: Infinity`).
  - **Selesai jika:** Akses tanpa login selalu redirect ke `/login` tanpa kedipan; user login tanpa `auditor_profile` diarahkan ke `/settings`.

- **Milestone 4 — Halaman `/settings` (Profil, Pegawai Lokal & Backup JSON)**
  - **Tugas:** Form edit `auditor_profile` (autofill default cabang), CRUD sederhana `master_employees` lokal cabang, tampilan *read-only* kamus kontrol/risiko/lookup, serta tombol **Download Backup JSON** (`kic-backup-{YYYY-MM-DD}.json`).
  - **Selesai jika:** Perubahan profil langsung ter-refleksi di default input `/kkp` dan `/print/konfirmasi`; backup JSON terunduh utuh.

- **Milestone 5 — Halaman `/kkp` (Checklist Bulanan & Input Cepat)**
  - **Tugas:** Tabel checklist per periode (`YYYY-MM`), filter status, pencarian `KODE / Maker`, tombol **Buat Draf Bulan Ini** (1 bulk insert dari bulan lalu), **Tandai Nihil massal** (1 query `.in()` + *Optimistic UI*), dan *drawer* form temuan dengan validasi **Zod**, dropdown berjenjang `KODE → RISK NAME`, field kontekstual `NOMOR KARTU` (khusus tipe `Kartu`), dan pengingat masking data nasabah.
  - **Selesai jika:** Auditor bisa menyelesaikan ±72% baris `Nihil` dalam hitungan detik, mencatat temuan dengan validasi `tanggal_closed >= tanggal_periksa`, dan `loading.tsx` tampil mulus saat ganti periode.

- **Milestone 6 — Upload `Sampel ER` & Export `.xlsx` (`exceljs` Lazy-Loaded)**
  - **Tugas:** Buat `lib/parseSampelEr.ts` (*client-side* parsing, deteksi header dinamis, normalisasi `ER0001 → ER00001`, filter hanya `kode_cabang` auditor, tampilkan *badge* `ER Alert` tanpa menimpa input manual). Buat `lib/exportKkpExcel.ts` (35 kolom persis Bagian 6, tanggal via `Date.UTC()`, `exceljs` di-*dynamic import*).
  - **Selesai jika:** Upload file ER nasional hanya mengirim baris cabang auditor ke DB, dan file `.xlsx` hasil export cocok 35 header & format dengan Excel asli.

- **Milestone 7 — Print-to-PDF (`/print/konfirmasi`)**
  - **Tugas:** Bangun route `/print/konfirmasi` dengan CSS `@media print` **A4 Landscape** (margin `10mm`, proporsi 9 kolom sesuai `03-design-systems.md`), blok metadata cabang, blok tanda tangan 4 pihak (`BIC`, `RICM`, `BOSM/OS/OO`, `BM`), toolbar `print:hidden` (filter status & edit tanggal tanda tangan), empty state `NIHIL`, dan penamaan otomatis `KIC_Konfirmasi_{kodeCabang}_{periode}.pdf`.
  - **Selesai jika:** Pratinjau cetak A4 Landscape rapi, header tabel berulang di halaman lanjutan, dan tidak ada baris/blok tanda tangan terpotong.

- **Milestone 8 — Dashboard Cabang (`/dashboard`), Verifikasi & Deploy**
  - **Tugas:** Bangun `/dashboard` dengan **Recharts** (*lazy-loaded* via `next/dynamic`): donut rasio status bulan aktif, bar chart temuan per *Maker*/Unit, dan tabel **Tindak Lanjut Temuan `Open`** lintas bulan diurutkan dari *aging* terlama. Lakukan uji regresi menyeluruh dan deploy ke **Vercel Hobby** dengan `vercel.json` (`{ "regions": ["sin1"] }`). *(Catatan: *keep-alive* GitHub Actions diatur mandiri oleh pemilik proyek.)*
  - **Selesai jika:** Seluruh *Acceptance Criteria* Bagian 8 terpenuhi, `npm run build` & `npm run lint` bersih, dan aplikasi live.

---

## 8. Acceptance Criteria MVP

1. Pengunjung belum login selalu di-redirect oleh server ke `/login` (1 *centered card*).
2. Auditor dapat membuat draf bulanan, menandai banyak baris `Nihil` sekaligus, dan mencatat temuan baru dengan validasi tanggal aktif.
3. Upload file `Sampel ER` nasional hanya menyisakan baris milik `kode_cabang` auditor dan menormalisasi `ER0001 → ER00001`.
4. File `.xlsx` hasil export memiliki tepat 35 kolom (`A`–`AI`) dengan format tanggal & angka yang sesuai file asli.
5. Halaman `/print/konfirmasi` tampil rapi pada A4 Landscape dengan 9 kolom proporsional, blok metadata cabang, blok tanda tangan 4 pihak, dan menampilkan `NIHIL` bila tidak ada temuan.
6. Dashboard menampilkan progres bulanan dan daftar *aging* temuan `Open` lintas bulan secara akurat.
7. Seluruh halaman konsisten dengan Atelier Ledger, mempertahankan navigasi empat halaman, mendukung layar sempit, dan menyertakan label/ikon pada status tanpa mengandalkan warna saja.