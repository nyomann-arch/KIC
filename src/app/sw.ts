/// <reference lib="esnext" />
/// <reference lib="webworker" />
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { CacheFirst, Serwist } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: false,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    {
      // Hanya aset build /_next/static/** yang immutable (hash-based).
      // Termasuk chunk exceljs/recharts → ter-cache on-demand saat pertama
      // dipakai, bukan dipreload.
      matcher: /\/_next\/static\//,
      handler: new CacheFirst({
        cacheName: "kic-next-static",
      }),
    },
  ],
  // TIDAK ADA rule untuk: navigasi/dokumen, RSC (?_rsc), /api/*,
  //   *.supabase.co → semua langsung ke network.
});

serwist.addEventListeners();
