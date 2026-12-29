import { createSerwistRoute } from "@serwist/turbopack";

const serwistRoute = createSerwistRoute({
  swSrc: "src/app/sw.ts",
  useNativeEsbuild: true,
  // Chunk exceljs (~930KB) tidak ikut precache; tetap ter-cache on-demand
  // lewat runtime CacheFirst /_next/static/ saat pertama dipakai.
  maximumFileSizeToCacheInBytes: 512 * 1024,
});

export const {
  dynamic,
  dynamicParams,
  revalidate,
  generateStaticParams,
} = serwistRoute;

export async function GET(
  request: Request,
  context: { params: Promise<{ path: string }> },
) {
  const response = await serwistRoute.GET(request, context);
  response.headers.set("Cache-Control", "no-cache");
  return response;
}
