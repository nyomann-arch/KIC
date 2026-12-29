export default function DashboardLoading() {
  return (
    <section className="max-w-7xl" role="status">
      <div className="h-3 w-44 animate-pulse rounded bg-surface-container-high" />
      <div className="mt-4 h-9 w-64 animate-pulse rounded bg-surface-container-high" />
      <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_repeat(3,minmax(0,0.7fr))]">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-40 animate-pulse rounded-md bg-surface-container-low"
          />
        ))}
      </div>
      <div className="mt-9 h-80 animate-pulse rounded bg-surface-container-low" />
      <div className="mt-10 h-64 animate-pulse rounded bg-surface-container-low" />
      <span className="sr-only">Memuat dashboard...</span>
    </section>
  );
}
