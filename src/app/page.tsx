import Image from "next/image";

const foundations = [
  ["Framework", "Next.js App Router"],
  ["Bahasa", "TypeScript"],
  ["Sistem visual", "Atelier Ledger"],
];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-8 sm:px-10 lg:px-12">
      <header className="flex items-center gap-3">
        <Image
          src="/kic-brand-logo-mark.jpeg"
          alt="Mark KIC"
          width={48}
          height={48}
          priority
          className="size-12 rounded-lg object-cover"
        />
        <div>
          <p className="font-display text-xl font-semibold text-primary">KIC</p>
          <p className="font-mono text-xs text-on-surface-variant">
            Kertas Kerja Internal Control
          </p>
        </div>
      </header>

      <section className="my-auto grid gap-12 py-20 md:grid-cols-[1.3fr_0.7fr] md:items-end md:gap-16">
        <div className="max-w-3xl">
          <p className="mb-5 font-mono text-xs uppercase tracking-[0.18em] text-secondary">
            Atelier Ledger · Ruang kerja auditor cabang
          </p>
          <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight text-on-surface sm:text-5xl">
            Pemeriksaan internal, tertata dengan tenang.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-on-surface-variant">
            Satu ruang kerja untuk mencatat pemeriksaan cabang dengan teliti,
            menjaga alur audit tetap jelas, dan menyiapkan dokumen resmi.
          </p>
        </div>

        <aside
          aria-labelledby="foundation-heading"
          className="rounded-lg border border-outline-variant bg-surface-container-lowest p-6 sm:p-8"
        >
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-on-surface-variant">
            Fondasi aplikasi
          </p>
          <h2
            id="foundation-heading"
            className="mt-3 font-display text-2xl font-semibold text-on-surface"
          >
            Siap dibangun
          </h2>
          <dl className="mt-6 divide-y divide-outline-variant">
            {foundations.map(([label, value]) => (
              <div
                key={label}
                className="flex items-baseline justify-between gap-4 py-3 first:pt-0 last:pb-0"
              >
                <dt className="text-sm text-on-surface-variant">{label}</dt>
                <dd className="font-mono text-xs text-on-surface">{value}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </section>

      <footer className="border-t border-outline-variant pt-4 font-mono text-xs text-on-surface-variant">
        Alat bantu pribadi untuk satu auditor cabang
      </footer>
    </main>
  );
}
