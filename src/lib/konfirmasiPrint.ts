import type { KkpEntryList, KkpStatus } from "@/lib/kic-types";

export type ConfirmationStatusFilter = "Semua temuan" | "Open" | "Closed";

export type ConfirmationRow = Pick<
  KkpEntryList,
  | "id"
  | "status"
  | "pokok_temuan"
  | "criteria"
  | "analisa_penyebab"
  | "nik_maker"
  | "nama_maker"
  | "tanggapan_agreed_action"
  | "usulan_perbaikan"
  | "target_date"
>;

const actionableStatuses: KkpStatus[] = ["Open", "Closed"];
const confirmationDateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function parseIsoDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

export function getConfirmationRows(
  entries: KkpEntryList[],
  statusFilter: ConfirmationStatusFilter,
): ConfirmationRow[] {
  return entries
    .filter(
      (entry) =>
        actionableStatuses.includes(entry.status) &&
        (statusFilter === "Semua temuan" || entry.status === statusFilter),
    )
    .sort(
      (left, right) =>
        left.kode_kontrol.localeCompare(right.kode_kontrol) ||
        (left.nik_maker ?? "").localeCompare(right.nik_maker ?? ""),
    );
}

export function getInspectionDateRange(entries: KkpEntryList[]) {
  let start: string | null = null;
  let end: string | null = null;
  for (const entry of entries) {
    const date = entry.tanggal_periksa;
    if (!parseIsoDate(date)) continue;
    if (!start || date < start) start = date;
    if (!end || date > end) end = date;
  }
  return start && end ? { start, end } : null;
}

export function formatConfirmationDate(value: string | null) {
  if (!value) return "—";
  const date = parseIsoDate(value);
  if (!date) return "—";
  return confirmationDateFormatter.format(date);
}
