import type { KkpEntry, KkpStatus, MasterControl } from "@/lib/kic-types";

export type DashboardEntry = Pick<
  KkpEntry,
  | "id"
  | "periode_bulan"
  | "kode_kontrol"
  | "tanggal_periksa"
  | "target_date"
  | "nik_maker"
  | "nama_maker"
  | "status"
  | "jumlah_temuan"
  | "pokok_temuan"
>;

export type StatusCount = { status: KkpStatus; jumlah: number };
export type FindingGroupBy = "Maker" | "Unit";
export type FindingGroup = { nama: string; jumlah: number };
export type OpenFollowUp = DashboardEntry & { agingHari: number };
export type AgingFilter = "Semua usia" | ">30 hari" | ">60 hari" | "Lewat target";

const statuses: KkpStatus[] = ["Nihil", "N/A", "Open", "Closed"];
const dayInMilliseconds = 24 * 60 * 60 * 1000;
const dashboardDateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function getStatusCounts(entries: DashboardEntry[]): StatusCount[] {
  const counts: Record<KkpStatus, number> = {
    Nihil: 0,
    "N/A": 0,
    Open: 0,
    Closed: 0,
  };
  for (const entry of entries) counts[entry.status] += 1;
  return statuses.map((status) => ({ status, jumlah: counts[status] }));
}

export function getFindingGroups(
  entries: DashboardEntry[],
  controls: MasterControl[],
  groupBy: FindingGroupBy,
): FindingGroup[] {
  const unitByCode = new Map(controls.map((control) => [control.kode, control.unit]));
  const groups = new Map<string, FindingGroup>();

  for (const entry of entries) {
    if (entry.jumlah_temuan <= 0) continue;
    const key =
      groupBy === "Unit"
        ? unitByCode.get(entry.kode_kontrol) || "Unit tidak diketahui"
        : entry.nik_maker || entry.nama_maker || "Maker belum diisi";
    const name =
      groupBy === "Maker" && entry.nama_maker
        ? entry.nik_maker
          ? `${entry.nama_maker} · ${entry.nik_maker}`
          : entry.nama_maker
        : key;
    const group = groups.get(key);
    if (group) group.jumlah += entry.jumlah_temuan;
    else groups.set(key, { nama: name, jumlah: entry.jumlah_temuan });
  }

  return Array.from(groups.values())
    .sort((left, right) => right.jumlah - left.jumlah || left.nama.localeCompare(right.nama, "id"))
    .slice(0, 8);
}

function parseIsoDate(value: string | null) {
  if (!value) return null;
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

export function getAgingDays(inspectionDate: string, today: string) {
  const inspected = parseIsoDate(inspectionDate);
  const current = parseIsoDate(today);
  if (!inspected || !current) return 0;
  return Math.max(0, Math.floor((current.getTime() - inspected.getTime()) / dayInMilliseconds));
}

export function getOpenFollowUps(entries: DashboardEntry[], today: string): OpenFollowUp[] {
  return entries
    .filter((entry) => entry.status === "Open")
    .map((entry) => ({
      ...entry,
      agingHari: getAgingDays(entry.tanggal_periksa, today),
    }))
    .sort(
      (left, right) =>
        right.agingHari - left.agingHari ||
        left.tanggal_periksa.localeCompare(right.tanggal_periksa) ||
        left.kode_kontrol.localeCompare(right.kode_kontrol),
    );
}

export function filterOpenFollowUps(
  entries: OpenFollowUp[],
  filter: AgingFilter,
  today: string,
) {
  return entries.filter((entry) => {
    if (filter === ">30 hari") return entry.agingHari > 30;
    if (filter === ">60 hari") return entry.agingHari > 60;
    if (filter === "Lewat target") {
      const targetDate = parseIsoDate(entry.target_date);
      const currentDate = parseIsoDate(today);
      return Boolean(targetDate && currentDate && targetDate.getTime() < currentDate.getTime());
    }
    return true;
  });
}

export function formatDashboardDate(value: string | null) {
  const date = parseIsoDate(value);
  if (!date) return "—";
  return dashboardDateFormatter.format(date);
}

export function getJakartaDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
