export default function SettingsLoading() {
  return (
    <section className="max-w-6xl" role="status">
      <div className="h-3 w-44 animate-pulse rounded bg-surface-container-high" />
      <div className="mt-4 h-9 w-64 animate-pulse rounded bg-surface-container-high" />
      <div className="mt-8 h-11 w-56 animate-pulse rounded bg-surface-container-low" />
      <div className="mt-6 h-72 animate-pulse rounded bg-surface-container-low" />
      <span className="sr-only">Memuat profil dan kamus...</span>
    </section>
  );
}
