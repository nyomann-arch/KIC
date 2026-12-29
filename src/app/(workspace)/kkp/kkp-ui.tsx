import { AlertCircle, Check } from "lucide-react";
import type { KkpStatus } from "@/lib/kic-types";

export const statuses: KkpStatus[] = ["Nihil", "N/A", "Open", "Closed"];
export const statusOptions = statuses.map((status) => ({
  value: status,
  label: status,
}));

const statusStyles: Record<KkpStatus, string> = {
  Nihil: "bg-status-nihil-bg text-status-nihil-text",
  "N/A": "bg-status-na-bg text-status-na-text",
  Open: "bg-status-open-bg text-status-open-text",
  Closed: "bg-status-closed-bg text-status-closed-text",
};

export type Feedback = { kind: "success" | "error"; message: string };

export function StatusBadge({ status }: { status: KkpStatus }) {
  const Icon = status === "Nihil" ? Check : status === "Open" ? AlertCircle : null;
  return (
    <span
      className={`inline-flex min-h-7 items-center gap-1.5 rounded-sm px-2 text-xs font-medium ${statusStyles[status]}`}
    >
      {Icon && <Icon aria-hidden="true" size={13} />}
      {status}
    </span>
  );
}

export function FeedbackBanner({ feedback }: { feedback: Feedback | null }) {
  if (!feedback) return null;
  return (
    <p
      role={feedback.kind === "error" ? "alert" : "status"}
      className={`mt-4 rounded-md border px-4 py-3 text-sm ${
        feedback.kind === "error"
          ? "border-error/30 bg-error-container text-on-error-container"
          : "border-outline-variant bg-surface-container-low text-on-surface"
      }`}
    >
      {feedback.message}
    </p>
  );
}
