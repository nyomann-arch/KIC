"use client";

import { useEffect, useRef, useState } from "react";

type SerwistWindow = {
  messageSkipWaiting: () => void;
  update: () => Promise<void>;
};

export function PwaUpdater() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [reloading, setReloading] = useState(false);
  const serwistRef = useRef<SerwistWindow | null>(null);

  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }

    let disposed = false;
    let onVisibilityChange: (() => void) | undefined;

    void import("@serwist/window").then(({ Serwist }) => {
      if (disposed) return;

      const serwist = new Serwist("/serwist/sw.js");
      serwistRef.current = serwist;

      serwist.addEventListener("waiting", () => {
        setUpdateAvailable(true);
      });
      serwist.addEventListener("controlling", () => {
        window.location.reload();
      });

      void serwist.register();

      onVisibilityChange = () => {
        if (document.visibilityState === "visible") {
          void serwist.update();
        }
      };
      document.addEventListener("visibilitychange", onVisibilityChange);
    });

    return () => {
      disposed = true;
      if (onVisibilityChange) {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
      serwistRef.current = null;
    };
  }, []);

  if (!updateAvailable) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-4 z-50 rounded-md border border-outline-variant bg-surface-container-lowest p-4 shadow-lg sm:left-auto sm:right-6 sm:w-80"
    >
      <p className="text-sm font-medium text-on-surface">Versi baru tersedia</p>
      <p className="mt-1 text-sm text-on-surface-variant">
        Muat ulang untuk memakai versi terbaru.
      </p>
      <button
        type="button"
        disabled={reloading}
        onClick={() => {
          setReloading(true);
          serwistRef.current?.messageSkipWaiting();
        }}
        className="mt-3 inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-on-primary transition-colors hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-60"
      >
        {reloading ? "Memuat…" : "Muat Ulang"}
      </button>
    </div>
  );
}
