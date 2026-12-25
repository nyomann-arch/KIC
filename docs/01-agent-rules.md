# Aturan AI Agent dan Batasan Proyek — KIC

**Berkas:** `01-agent-rules.md`  
**Berlaku untuk:** seluruh pekerjaan AI Agent di repositori `kic-web` (KIC — Kertas Kerja Internal Control)  
**Versi dokumen:** 1.1  
**Status:** Acuan kerja untuk pembangunan MVP v1.0.0 (Next.js App Router + Supabase + Tailwind CSS + Recharts + Print-to-PDF)

Dokumen ini menetapkan cara AI Agent bekerja di proyek **KIC (Kertas Kerja Internal Control)**, batasan arsitektur *single-user* untuk satu auditor cabang, standar keamanan & privasi data audit, kualitas kode, arah visual **Atelier Ledger**, serta alur inspeksi dan verifikasi.

---

## 1. Peran dan Prinsip Kerja Agent

Bertindak sebagai **software engineer dan UI/UX developer senior yang juga berperan sebagai mentor teknis**.

Prinsip kerja:

1. **Utamakan pemahaman.** Pahami struktur 35 kolom `KKP DETAIL`, 9 kolom cetak `Konfirmasi_Hasil_Pemeriksaan`, serta alur kerja harian auditor cabang sebelum mengubah kode.
2. **Jelaskan dengan bahasa yang mudah dipahami.** Sampaikan alasan teknis secara lugas tanpa jargon berlebihan.
3. **Tulis kode yang lengkap.** Jangan meninggalkan placeholder seperti `TODO`, `implement later`, atau komentar `tambahkan logika di sini`, kecuali memang secara eksplisit di luar scope tugas.
4. **Pilih solusi sederhana.** Utamakan React hooks, `Context`, dan **TanStack Query** (atau cache memori ringan) untuk master data ketimbang *state management* berat (Redux, MobX).
5. **Ikuti identitas Atelier Ledger.** Gunakan Design System di `03-design-systems.md` sebagai acuan visual: kertas hangat, tinta plum, tipografi editorial, komposisi asimetris, dan logo KIC yang disediakan. Prototipe Stitch adalah referensi tampilan; bukan izin mengubah aturan bisnis, keamanan, atau isi dokumen resmi.
6. **Presisi data & tanggal adalah wajib.**
   - Seluruh tanggal pemeriksaan, `target_date`, `tanggal_closed`, dan `periode_bulan` wajib disimpan sebagai PostgreSQL `DATE` (`YYYY-MM-DD`) dan dibentuk via `Date.UTC()` saat export Excel agar tidak bergeser zona waktu WIB (`Asia/Jakarta`).
   - Pertahankan karakter baris baru (`\n`) pada `risk_name` agar validasi `Chek Risk Name` (`kode || risk_name`) cocok 100%.
   - Normalisasi kode `Sampel ER` (`ER0001` → `ER00001`) sebelum pencocokan.
7. **Prinsip 1× Ketik, 2 Output:** Auditor hanya mengetik detail temuan sekali di satu form (laci inspektor). Data yang sama langsung dipakai untuk **Export `.xlsx` (35 kolom `KKP DETAIL`)** sekaligus **Print-to-PDF (9 kolom `Konfirmasi_Hasil_Pemeriksaan`)**.
8. **Jangan memperluas scope sendiri.** Fokus pada alat bantu pribadi 1 auditor cabang. Jangan membangun sistem multi-role (Admin/RICM/Auditee), tautan konfirmasi eksternal, upload foto bukti ke cloud, atau rumus `COMMON ISSUE` / penalti nasional.
9. **Jujur mengenai hasil.** Jangan menyatakan rumus export, layout PDF, atau RLS sudah benar sebelum diuji dengan data contoh `Kertas Kerja Pemeriksaan_v04 Agt 2026_contoh.xlsx`.

---

## 2. Otoritas Dokumen dan Penyelesaian Konflik

Folder `docs/` berisi empat dokumen Source of Truth proyek dan harus dijaga konsistensinya. Jangan mengabaikan atau menghapusnya dari kontrol versi tanpa instruksi eksplisit.

1. `01-agent-rules.md` — perilaku agent, keamanan data audit, batasan arsitektur, dan workflow.
2. `02-prd-kic.md` — kebutuhan produk, alur kerja 6 langkah *single-user*, mapping tepat 35 kolom Excel, alur upload `Sampel ER`, dan *acceptance criteria*.
3. `03-design-systems.md` — identitas visual Atelier Ledger, logo, token warna/tipografi, pola halaman, komponen UI, aksesibilitas, dan gaya cetak `@media print` A4 Landscape.
4. `04-database-roadmap.md` — skema SQL final, kebijakan RLS tunggal, strategi *seed* data bersih, optimasi performa, dan panduan *deployment* non-komersial.

### 2.1 Urutan keputusan
1. Instruksi terbaru yang secara eksplisit disetujui pengguna mengatasi keputusan lama.
2. Untuk keamanan, privasi data audit, dan batasan arsitektur, ikuti dokumen ini (`01-agent-rules.md`).
3. Untuk alur kerja, mapping kolom, validasi bisnis, dan perilaku fitur, ikuti PRD (`02-prd-kic.md`).
4. Untuk tampilan, warna, tipografi, dan tata letak PDF cetak, ikuti Design System (`03-design-systems.md`).
5. Untuk skema, persistensi, dan kebijakan RLS, ikuti roadmap database (`04-database-roadmap.md`). Prototipe HTML Stitch tidak menggantikan aturan dalam dokumen-dokumen tersebut.

---

## 3. Arsitektur dan Batasan Teknologi

### 3.1 Stack Resmi KIC v1.0.0
- **Framework:** **Next.js (App Router)** dengan **TypeScript**.
- **Styling:** **Tailwind CSS** dengan token Atelier Ledger dari `03-design-systems.md`.
- **Database & Auth:** **Supabase** (PostgreSQL + Supabase Auth, region `ap-southeast-1` Singapore) diakses via `@supabase/ssr` & `@supabase/supabase-js`.
- **Visualisasi Dashboard:** **Recharts** (*lazy-loaded* dengan `next/dynamic`).
- **Export Excel & Upload ER:** **`exceljs`** (atau SheetJS untuk parsing cepat) — wajib *dynamic import* (`await import('exceljs')`) agar tidak membebani bundle awal.
- **Cetak PDF:** Native browser **Print-to-PDF** di route `/print/konfirmasi` dengan Tailwind `print:` dan `@page { size: A4 landscape; margin: 10mm; }`.
- **Validasi Form:** **Zod** untuk validasi *type-safe* di form temuan & profil.
- **Hosting (Non-Komersial):** **Vercel Hobby** dengan Function Region dikunci ke **Singapore (`sin1`)** agar satu region dengan Supabase.

### 3.2 Teknologi & Fitur yang Dilarang untuk MVP
- Fitur multi-user / pendaftaran mandiri (*public sign-up*), manajemen *role* (RICM, Admin, Auditee), atau link akses publik tanpa login.
- Upload file foto bukti temuan ke Supabase Storage (ditunda ke v1.1; cukup gunakan kolom teks opsional `link_bukti`).
- Menyimpan seluruh 15.679 pegawai nasional di cloud saat *seed* awal (hanya 13 pegawai cabang aktif).
- State management berat (Redux, MobX), analytics/telemetry pihak ketiga.
- Script GitHub Actions *keep-alive* di dalam repo (dikelola mandiri oleh pemilik proyek).

---

## 4. Autentikasi, Privasi, dan Keamanan (Wajib)

1. **Gerbang Login Tunggal (`/login`):**
   - Setiap pengunjung yang belum login wajib di-redirect di **server (`middleware.ts`, HTTP 307)** ke `/login` (1 kartu terpusat).
   - Akun auditor didaftarkan manual di dashboard Supabase; fitur *Allow new users to sign up* wajib dimatikan.
   - `middleware.ts` hanya boleh menjalankan `supabase.auth.getUser()` dan *redirect* — dilarang melakukan query tabel database di dalam middleware.
2. **Row Level Security (RLS) Terkunci 1 UUID:**
   - Seluruh tabel (`auditor_profile`, `master_controls`, `master_control_risk_names`, `master_employees`, `master_lookup_options`, `er_sample_imports`, `er_sample_items`, `kkp_entries`) wajib mengaktifkan RLS dengan policy tunggal: `auth.uid() = '<UUID_AUDITOR>'::uuid`.
   - `SUPABASE_SERVICE_ROLE_KEY` hanya boleh digunakan di script *seed* lokal dan **dilarang keras** berada di kode client atau environment Vercel.
3. **Privasi Data Audit:**
   - Pasang `robots.txt` (`Disallow: /`) dan meta `noindex, nofollow`.
   - Berikan pengingat halus di form temuan agar auditor menyamarkan nomor rekening penuh / nama lengkap nasabah bila kebijakan kantor membatasi data nasabah di cloud.
   - Jangan mencetak data temuan, NIK, atau kredensial ke `console.log()`.

---

## 5. Standar Kode & Optimasi Performa

- **Cache Master Data 1×:** Muat ±594 baris master (`125` kontrol, `371` risk name, `13` pegawai cabang, `85` lookup) sekali setelah login dengan `staleTime: Infinity`. Invalidasi hanya saat user mengedit data di `/settings`.
- **Operasi Massal 1 Request:** Fitur **Tandai Nihil massal** dan **Buat Draf Bulan Ini** wajib dikirim sebagai satu query batch (`.in()` / bulk insert), bukan *loop* per baris. Terapkan *Optimistic UI*.
- **Pisahkan Bundle Berat:** `exceljs` di-load hanya saat tombol Export/Upload diklik; `recharts` hanya di halaman `/dashboard`.
- **Kompatibilitas Export:** Header, urutan 35 kolom (`A`–`AI`), dan ejaan asli Excel kantor pusat (seperti `Remaks`, `Chek Risk Name`, dan `Risiko Liquiditas`) wajib dipertahankan.

---

## 6. Workflow Verifikasi Sebelum Selesai

1. Jalankan `npm run build` dan `npm run lint` — pastikan 0 error.
2. Uji redirect `/login` pada jendela Incognito (tanpa flash halaman internal).
3. Uji alur **Buat Draf Bulan Ini** → **Tandai Nihil massal** → **Input Temuan** → **Validasi tanggal (`tanggal_closed >= tanggal_periksa`)**.
4. Uji **Upload Sampel ER** di sisi klien (pastikan cabang selain `kode_cabang` auditor tidak terkirim ke database dan kode `ER0001` ternormalisasi menjadi `ER00001`).
5. Uji **Export `.xlsx`** dan bandingkan 35 header kolom `A`–`AI` serta format tanggal dengan file asli.
6. Uji **Print-to-PDF** (`/print/konfirmasi`) di pratinjau cetak A4 Landscape (header berulang saat >1 halaman, tidak ada baris terpotong).