import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-5 py-12">
      <section className="w-full max-w-sm rounded-lg border border-outline-variant bg-surface-container-lowest p-7 text-center sm:p-8">
        <BrandMark size={48} className="mx-auto mb-4 size-12 rounded-lg" />
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-secondary">
          KIC
        </p>
        <h1 className="mt-3 font-display text-headline-md text-on-surface">
          Halaman tidak ditemukan
        </h1>
        <p className="mt-2 text-sm leading-6 text-on-surface-variant">
          Alamat yang dibuka tidak tersedia atau sudah dipindahkan.
        </p>
        <Link
          href="/kkp"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-primary"
        >
          Kembali ke Kertas Kerja
        </Link>
      </section>
    </main>
  );
}
