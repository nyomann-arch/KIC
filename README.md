# KIC — Kertas Kerja Internal Control

Aplikasi web pribadi untuk membantu auditor cabang mencatat pemeriksaan internal dan menyiapkan output kerja. KIC menggunakan Next.js App Router, TypeScript, Tailwind CSS, Supabase, dan identitas visual Atelier Ledger.

## Menjalankan aplikasi

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`. Pemeriksaan proyek:

```bash
npm run lint
npm run typecheck
npm run build
```

## Catatan privasi

Aplikasi mengirim `noindex, nofollow` dan `robots.txt` melarang crawling seluruh path. Ini mengurangi pengindeksan mesin pencari, tetapi bukan kontrol akses; autentikasi dan pembatasan data diterapkan pada milestone berikutnya. Jangan memasukkan data audit nyata ke halaman awal, log, atau repositori.

Deployment Vercel menargetkan region `sin1` melalui `vercel.json`.
