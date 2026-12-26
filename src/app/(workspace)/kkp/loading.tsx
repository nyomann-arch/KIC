export default function KertasKerjaLoading() {
  return (
    <section className="max-w-7xl" role="status">
      <div className="h-3 w-36 animate-pulse rounded bg-surface-container-high" />
      <div className="mt-4 h-9 w-64 animate-pulse rounded bg-surface-container-high" />
      <div className="mt-8 h-12 animate-pulse rounded bg-surface-container-low" />
      <div className="mt-4 h-64 animate-pulse rounded bg-surface-container-low" />
      <span className="sr-only">Memuat kertas kerja...</span>
    </section>
  );
}
