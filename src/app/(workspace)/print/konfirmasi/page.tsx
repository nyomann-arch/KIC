import type { Metadata } from "next";
import { ExportPanel } from "./export-panel";
import { ConfirmationPreview } from "./confirmation-preview";

export const metadata: Metadata = {
  title: "Konfirmasi & Export",
};

export default function KonfirmasiPage() {
  return (
    <>
      <section className="max-w-3xl print:hidden">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-secondary">
          Dokumen resmi
        </p>
        <h1 className="mt-3 font-display text-display-lg-mobile text-on-surface sm:text-display-lg">
          Konfirmasi &amp; Export
        </h1>
        <p className="mt-4 max-w-2xl text-body-md leading-7 text-on-surface-variant">
          Impor Sampel ER cabang sebagai referensi, atau unduh data kertas kerja
          ke format Excel kantor.
        </p>
      </section>
      <div className="print:hidden">
        <ExportPanel />
      </div>
      <ConfirmationPreview />
    </>
  );
}
