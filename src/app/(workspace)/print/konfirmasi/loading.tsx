export default function KonfirmasiLoading() {
  return (
    <section className="max-w-7xl" role="status">
      <div className="h-3 w-40 animate-pulse rounded bg-surface-container-high" />
      <div className="mt-4 h-9 w-72 animate-pulse rounded bg-surface-container-high" />
      <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,0.8fr)]">
        {[0, 1].map((item) => (
          <div
            key={item}
            className="h-56 animate-pulse rounded bg-surface-container-low"
          />
        ))}
      </div>
      <div className="mt-8 h-[36rem] animate-pulse rounded bg-surface-container-low" />
      <span className="sr-only">Memuat konfirmasi dan export...</span>
    </section>
  );
}
