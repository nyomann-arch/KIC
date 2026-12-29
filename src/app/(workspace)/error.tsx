"use client";

import { LoaderCircle } from "lucide-react";

export default function WorkspaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section
      role="alert"
      className="mx-auto mt-10 max-w-xl rounded-md border border-error/30 bg-error-container p-6 text-on-error-container"
    >
      <h1 className="font-display text-headline-md">
        Terjadi kesalahan
      </h1>
      <p className="mt-2 text-sm leading-6">
        {error.message ||
          "Bagian ruang kerja gagal dimuat. Coba muat ulang halaman."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-primary"
      >
        <LoaderCircle aria-hidden="true" size={16} />
        Coba lagi
      </button>
    </section>
  );
}
