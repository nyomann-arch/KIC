"use client";

import { LoaderCircle } from "lucide-react";

export function ConfirmAction({
  message,
  confirmLabel,
  cancelLabel,
  busy = false,
  busyLabel,
  destructive = false,
  onConfirm,
  onCancel,
}: {
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  busy?: boolean;
  busyLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div
      role="group"
      aria-label={message}
      className="flex flex-wrap items-center gap-2 rounded-md border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm"
    >
      <span className={`font-medium ${destructive ? "text-error" : "text-on-surface"}`}>
        {message}
      </span>
      <button
        type="button"
        disabled={busy}
        onClick={onConfirm}
        className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-xs font-medium focus-visible:outline-2 ${
          destructive
            ? "bg-error text-on-error hover:opacity-90 focus-visible:outline-error"
            : "bg-primary text-on-primary hover:bg-primary-container focus-visible:outline-primary"
        } disabled:cursor-wait disabled:opacity-60`}
      >
        {busy && (
          <LoaderCircle className="animate-spin" aria-hidden="true" size={14} />
        )}
        {busy ? (busyLabel ?? "Memproses...") : confirmLabel}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={onCancel}
        className="min-h-9 rounded-md border border-outline-variant px-3 text-xs text-on-surface-variant hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
      >
        {cancelLabel}
      </button>
    </div>
  );
}
