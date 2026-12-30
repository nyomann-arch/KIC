# KIC — Kertas Kerja Internal Control

Aplikasi web pribadi untuk membantu auditor cabang mencatat pemeriksaan internal dan menyiapkan output kerja. KIC menggunakan Next.js App Router, TypeScript, Tailwind CSS, Supabase, dan identitas visual Atelier Ledger.

Folder `docs/` sengaja disimpan lokal sebagai dokumentasi internal dan diabaikan Git.

## Menjalankan aplikasi

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`. Pemeriksaan proyek:

```bash
npm run lint
npm run typecheck
npm test
npm run build
python -m unittest discover -s tests -v
```

Untuk mengaktifkan login, salin `.env.example` menjadi `.env.local`, lalu isi
URL dan publishable key (atau anon key) dari proyek Supabase. Jangan gunakan
service-role key pada aplikasi.

Route selain `/login` dilindungi `src/proxy.ts`. Setelah akun auditor masuk,
profil yang belum ada diarahkan ke `/settings`. Di halaman `/settings` auditor
dapat mengedit profil cabang, mengelola
pegawai lokal, meninjau kamus kontrol/risiko/lookup, dan mengunduh backup JSON
yang mencakup profil, master, kertas kerja, serta data Sampel ER milik akun.
Halaman `/kkp` memuat checklist per bulan, pembuatan draf dari periode lalu,
pembaruan Nihil massal, editor temuan, serta penghapusan baris dengan
konfirmasi eksplisit dan badge referensi Sampel ER. Halaman
`/print/konfirmasi` dapat menganalisis file Sampel ER `.xlsx`/`.csv` di browser
sebelum menyimpan data khusus cabang auditor, serta mengunduh KKP `.xlsx`
dengan 35 kolom resmi. Pratinjau konfirmasi menyediakan filter status, tanggal
tanda tangan, dan cetak/simpan PDF A4 landscape dengan metadata cabang serta
empat blok tanda tangan. Dashboard menampilkan rasio status periode aktif,
temuan per Maker/Unit, dan tindak lanjut Open lintas periode yang diurutkan
berdasarkan aging.

Ruang kerja memakai sidebar yang dapat diciutkan di layar desktop dan navbar
bermenu di layar lebih kecil; keadaan sidebar disimpan lokal di browser.
Dropdown form memakai listbox Radix Select yang dapat dioperasikan dengan
keyboard; daftar kode kontrol juga dapat dicari. Pemilih tanggal dan bulan
memakai grid kalender/popover Radix Popover dengan format nilai ISO. Tabel
lebar tetap berupa tabel dengan gulir horizontal pada layar sempit. Antarmuka
memakai animasi mikro (transisi halaman, hover kartu, angka count-up) yang
menghormati `prefers-reduced-motion`. Grafik dashboard dan pustaka Excel
dimuat hanya pada route atau aksi yang membutuhkannya.

Di luar cakupan milestone MVP, aplikasi sudah dipasang sebagai PWA yang
dapat di-install dengan notifikasi "Versi baru tersedia" dan tombol muat
ulang manual (service worker Serwist, tanpa auto-reload dan tanpa
meng-cache dokumen/RSC/API/data terautentikasi), beserta paket optimasi:
satu `queryKey` React Query bersama untuk `kkp_entries` satu periode dengan
subset kolom per kebutuhan (list, metrik dashboard, dan detail penuh hanya
saat drawer dibuka), `QueryProviders` tunggal di root layout, memoisasi
turunan yang mahal, error/loading boundary per route, metadata per halaman,
`reactCompiler`, dan security headers dasar. Rincian fase dan status ada
pada dokumentasi internal `docs/05-pwa-update-dan-optimasi.md`.

`npm test` menjalankan tes logika TypeScript/JavaScript; tes generator seed
Python dijalankan terpisah dengan perintah `unittest` di atas.
Middleware dinamai `proxy.ts` karena konvensi tersebut menggantikan
`middleware.ts` pada Next.js 16.

## Fondasi Supabase (Milestone 2)

1. Buat proyek Supabase Free Tier di region Singapore (`ap-southeast-1`), nonaktifkan **Allow new users to sign up**, lalu buat satu akun auditor secara manual.
2. Ganti semua UUID all-zero di `supabase/schema.sql` dengan UUID akun auditor tersebut, kemudian jalankan file itu sekali di SQL Editor sebagai project owner. Jangan pernah memakai service-role key dari browser atau memasukkannya ke repositori.
3. Siapkan Python dan dependency pembaca workbook, lalu buat seed lokal:

   ```powershell
   python -m pip install -r requirements-seed.txt
   python scripts/seed_from_excel.py `
     --input "C:\path\to\Kertas Kerja Pemeriksaan_v04 Agt 2026_contoh.xlsx" `
     --auditor-uuid "UUID-AKUN-AUDITOR"
   ```

   Periksa ringkasan jumlah yang dicetak oleh generator. File `supabase/seed.local.sql` berisi data profil/master hasil ekstraksi dan diabaikan Git karena dapat mengandung data personal; jalankan secara lokal di SQL Editor setelah schema dibuat. Jangan commit file workbook atau seed lokal.

Seed generator tidak mengimpor baris pemeriksaan, Sampel ER nasional, atau data audit transaksi. Akun Supabase, region proyek, dan pengaturan sign-up harus dibuat/dikonfirmasi secara manual di dashboard Supabase.

## Catatan privasi

Aplikasi mengirim `noindex, nofollow` dan `robots.txt` melarang crawling seluruh path. Ini mengurangi pengindeksan mesin pencari, tetapi bukan kontrol akses; autentikasi, policy RLS Supabase, dan validasi sesi pada mutasi menjaga akses data. File backup dapat berisi data personal dan audit, jadi simpan secara aman dan jangan commit ke repositori.

Deployment Vercel menargetkan region `sin1` melalui `vercel.json`.
