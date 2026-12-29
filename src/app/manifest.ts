import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KIC — Kertas Kerja Internal Control",
    short_name: "KIC",
    description:
      "Ruang kerja pribadi auditor cabang untuk pemeriksaan internal.",
    start_url: "/",
    display: "standalone",
    background_color: "#f9f9f6",
    theme_color: "#f9f9f6",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
