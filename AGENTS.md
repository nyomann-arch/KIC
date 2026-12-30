<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Catatan proyek KIC

- Verifikasi: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
- Folder `docs/` adalah dokumentasi internal yang sengaja diabaikan Git; `README.md` menjelaskan cakupannya. `tests/test_seed_from_excel.py` tetap ter-track sebagai tes generator seed.
- Aplikasi hanya mode terang (dark mode telah dihapus); state UI yang tersisa hanya lebar sidebar di `localStorage`.
- Komponen form bersama: `SelectField` (Radix Select), `DateField`/`MonthField` (Radix Popover). Jangan kembalikan input `type="date"`/`type="month"` native.
- `exceljs` dan `recharts` wajib tetap lazy-load (`await import()` / `next/dynamic`); jangan impor statis.
- PWA sudah dipasang via Serwist (`@serwist/turbopack`, bukan `next-pwa`/plugin webpack): source worker `src/app/sw.ts`, route `src/app/serwist/[path]/route.ts` → `/serwist/sw.js` (`Cache-Control: no-cache`), updater `src/components/pwa-updater.tsx`. SW tidak boleh meng-cache dokumen/RSC/API/`*.supabase.co`; matcher `src/proxy.ts` sudah mengecualikan `serwist`. Chunk `exceljs` sengaja dikecualikan dari precache lewat `maximumFileSizeToCacheInBytes`. Detail di `docs/05-pwa-update-dan-optimasi.md`.
- Data `kkp_entries` satu periode hanya lewat satu `queryKey` React Query bersama; `QueryProviders` dipasang sekali di root layout dengan `master-data` yang tidak jalan di `/login`. Fetch memakai subset kolom per kebutuhan: `KkpEntryList` untuk daftar/pratinjau, `KkpEntryMetrics` untuk dashboard, dan `useKkpEntryDetail(id)` (full row) hanya saat drawer dibuka — jangan kembalikan `select("*")` untuk list.
