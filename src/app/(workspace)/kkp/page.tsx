import type { Metadata } from "next";
import { Suspense } from "react";
import { KertasKerjaWorkspace } from "./workspace";

export const metadata: Metadata = {
  title: "Kertas Kerja",
};

type PageProps = {
  searchParams: Promise<{ periode?: string | string[] }>;
};

function currentJakartaMonth() {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
  })
    .formatToParts(new Date())
    .reduce<Record<string, string>>((values, part) => {
      if (part.type === "year" || part.type === "month") {
        values[part.type] = part.value;
      }
      return values;
    }, {});
  return `${parts.year}-${parts.month}`;
}

export default async function KertasKerjaPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedPeriod = Array.isArray(params.periode)
    ? params.periode[0]
    : params.periode;
  const period =
    requestedPeriod && /^\d{4}-(0[1-9]|1[0-2])$/.test(requestedPeriod)
      ? requestedPeriod
      : currentJakartaMonth();

  return (
    <Suspense
      fallback={
        <p role="status" className="text-sm text-on-surface-variant">
          Memuat kertas kerja...
        </p>
      }
    >
      <KertasKerjaWorkspace key={period} period={period} />
    </Suspense>
  );
}
