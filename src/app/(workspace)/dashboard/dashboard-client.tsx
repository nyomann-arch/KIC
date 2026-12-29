"use client";

import dynamic from "next/dynamic";
import { AlertCircle, ArrowRight, Clock3, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useMasterData } from "@/app/(workspace)/providers";
import { SelectField } from "@/components/select-field";
import {
  filterOpenFollowUps,
  formatDashboardDate,
  getAgingDays,
  getFindingGroups,
  getJakartaDate,
  getOpenFollowUps,
  getStatusCounts,
  type AgingFilter,
  type DashboardEntry,
  type FindingGroupBy,
} from "@/lib/dashboardMetrics";
import { createClient } from "@/lib/supabase/client";

const DashboardCharts = dynamic(
  () => import("./dashboard-charts").then((module) => module.DashboardCharts),
  {
    ssr: false,
    loading: () => (
      <div
        aria-label="Memuat grafik dashboard"
        className="grid gap-8 xl:grid-cols-2"
      >
        {[0, 1].map((item) => (
          <div
            key={item}
            className="h-80 animate-pulse border-y border-outline-variant bg-surface-container-low"
          />
        ))}
      </div>
    ),
  },
);

const dashboardColumns =
  "id, periode_bulan, kode_kontrol, tanggal_periksa, target_date, nik_maker, nama_maker, status, jumlah_temuan, pokok_temuan";
const emptyEntries: DashboardEntry[] = [];

async function fetchCurrentPeriod(period: string): Promise<DashboardEntry[]> {
  const supabase = createClient();
  const entries: DashboardEntry[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from("kkp_entries")
      .select(dashboardColumns)
      .eq("periode_bulan", `${period}-01`)
      .order("kode_kontrol")
      .order("nik_maker")
      .range(offset, offset + 999);
    if (error) throw new Error("Ringkasan periode gagal dimuat.");
    const page = (data ?? []) as DashboardEntry[];
    entries.push(...page);
    if (page.length < 1000) return entries;
    offset += page.length;
  }
}

async function fetchOpenFollowUps(): Promise<DashboardEntry[]> {
  const supabase = createClient();
  const entries: DashboardEntry[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from("kkp_entries")
      .select(dashboardColumns)
      .eq("status", "Open")
      .order("tanggal_periksa")
      .order("kode_kontrol")
      .range(offset, offset + 999);
    if (error) throw new Error("Daftar tindak lanjut Open gagal dimuat.");
    const page = (data ?? []) as DashboardEntry[];
    entries.push(...page);
    if (page.length < 1000) return entries;
    offset += page.length;
  }
}

function useCountUp(target: number, active: boolean, duration = 700) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      if (reduced) {
        setValue(target);
        return;
      }
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, active, duration]);
  return active ? value : 0;
}

function CountUp({ value, duration = 700 }: { value: number; duration?: number }) {
  return <>{useCountUp(value, true, duration)}</>;
}

const agingFilters: AgingFilter[] = [
  "Semua usia",
  ">30 hari",
  ">60 hari",
  "Lewat target",
];

function currentJakartaPeriod() {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}`;
}

function formatPeriod(period: string) {
  const date = new Date(`${period}-01T00:00:00.000Z`);
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function DashboardClient() {
  const searchParams = useSearchParams();
  const requestedPeriod = searchParams.get("periode");
  const period =
    requestedPeriod && /^\d{4}-(0[1-9]|1[0-2])$/.test(requestedPeriod)
      ? requestedPeriod
      : currentJakartaPeriod();
  const { data: masterData } = useMasterData();
  const [findingGroupBy, setFindingGroupBy] = useState<FindingGroupBy>("Maker");
  const [agingFilter, setAgingFilter] = useState<AgingFilter>("Semua usia");
  const periodQuery = useQuery({
    queryKey: ["dashboard-period", period],
    queryFn: () => fetchCurrentPeriod(period),
    staleTime: 0,
    gcTime: Infinity,
    retry: false,
    refetchOnWindowFocus: true,
  });
  const openQuery = useQuery({
    queryKey: ["dashboard-open-follow-ups"],
    queryFn: fetchOpenFollowUps,
    staleTime: 0,
    gcTime: Infinity,
    retry: false,
    refetchOnWindowFocus: true,
  });
  const periodEntries = periodQuery.data ?? emptyEntries;
  const today = getJakartaDate();
  const statusCounts = useMemo(
    () => getStatusCounts(periodEntries),
    [periodEntries],
  );
  const findingGroups = useMemo(
    () =>
      getFindingGroups(
        periodEntries,
        masterData?.controls ?? [],
        findingGroupBy,
      ),
    [findingGroupBy, masterData?.controls, periodEntries],
  );
  const openFollowUps = useMemo(
    () => getOpenFollowUps(openQuery.data ?? [], today),
    [openQuery.data, today],
  );
  const filteredFollowUps = useMemo(
    () => filterOpenFollowUps(openFollowUps, agingFilter, today),
    [agingFilter, openFollowUps, today],
  );
  const totalFindings = periodEntries.reduce(
    (total, entry) => total + entry.jumlah_temuan,
    0,
  );
  const completedCount =
    (statusCounts.find((item) => item.status === "Nihil")?.jumlah ?? 0) +
    (statusCounts.find((item) => item.status === "N/A")?.jumlah ?? 0) +
    (statusCounts.find((item) => item.status === "Closed")?.jumlah ?? 0);
  const completedPercent = periodEntries.length
    ? Math.round((completedCount / periodEntries.length) * 100)
    : 0;
  const overdueCount = filterOpenFollowUps(openFollowUps, "Lewat target", today).length;
  const oldestOpen = openFollowUps[0];
  const hasQueryError = periodQuery.error || openQuery.error;

  return (
    <section className="max-w-7xl">
      <header className="flex flex-col justify-between gap-5 border-b border-outline-variant pb-6 md:flex-row md:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-secondary">
            Progres dan tindak lanjut · {formatPeriod(period)}
          </p>
          <h1 className="mt-3 font-display text-display-lg-mobile text-on-surface sm:text-display-lg">
            Dashboard cabang
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-on-surface-variant">
            Ikhtisar pemeriksaan periode aktif dan prioritas temuan Open lintas
            periode, berdasarkan tanggal pemeriksaan.
          </p>
        </div>
        <Link
          href={`/kkp?periode=${encodeURIComponent(period)}`}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-outline-variant bg-surface-container-lowest px-4 text-sm font-medium text-on-surface hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary"
        >
          Buka Kertas Kerja
          <ArrowRight aria-hidden="true" size={16} />
        </Link>
      </header>

      {hasQueryError && (
        <p
          role="alert"
          className="mt-5 rounded-md border border-error/30 bg-error-container px-4 py-3 text-sm text-on-error-container"
        >
          {periodQuery.error?.message ?? openQuery.error?.message} Periksa
          koneksi Supabase dan policy RLS.
        </p>
      )}

      <div className="mt-7 grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_repeat(3,minmax(0,0.7fr))]">
        <section className="flex min-h-40 flex-col justify-between rounded-md bg-primary px-5 py-5 text-on-primary transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:px-6">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.13em] text-on-primary/75">
            <AlertCircle aria-hidden="true" size={15} />
            Perlu tindak lanjut
          </div>
          <div className="mt-6 flex items-end justify-between gap-4">
            <div>
              <p className="font-display text-4xl font-semibold leading-none">
                {openQuery.isLoading ? "—" : <CountUp value={openFollowUps.length} />}
              </p>
              <p className="mt-2 text-sm text-on-primary/80">
                temuan Open lintas periode
              </p>
            </div>
            {oldestOpen && (
              <p className="max-w-36 text-right font-mono text-xs leading-5 text-on-primary/80">
                Tertua
                <br />
                {oldestOpen.agingHari} hari
              </p>
            )}
          </div>
        </section>
        <MetricCard
          label="Pemeriksaan periode ini"
          value={periodEntries.length}
          detail={`${completedPercent}% nihil, N/A, atau closed`}
          loading={periodQuery.isLoading}
        />
        <MetricCard
          label="Total temuan"
          value={totalFindings}
          detail={`Periode ${period}`}
          loading={periodQuery.isLoading}
        />
        <MetricCard
          label="Lewat target"
          value={overdueCount}
          detail="Tindak lanjut melewati tanggal target"
          loading={openQuery.isLoading}
          alert={overdueCount > 0}
        />
      </div>

      <div className="mt-9">
        <DashboardCharts
          statusCounts={statusCounts}
          findingGroups={findingGroups}
          groupBy={findingGroupBy}
          onGroupByChange={setFindingGroupBy}
        />
      </div>

      <section className="mt-10">
        <div className="flex flex-col justify-between gap-4 border-b border-outline-variant pb-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-secondary">
              Monitoring lintas periode
            </p>
            <h2 className="mt-2 font-display text-headline-lg text-on-surface">
              Tindak lanjut temuan Open
            </h2>
            <p className="mt-1 text-sm text-on-surface-variant">
              Diurutkan dari usia pemeriksaan terlama.
            </p>
          </div>
          <div className="grid gap-1.5 text-sm text-on-surface">
            <span className="font-medium">Filter aging</span>
            <SelectField
              value={agingFilter}
              ariaLabel="Filter aging"
              placeholder="Semua usia"
              options={agingFilters.map((filter) => ({
                value: filter,
                label: filter,
              }))}
              onValueChange={(value) => setAgingFilter(value as AgingFilter)}
            />
          </div>
        </div>

        <div className="table-scroll mt-3 border-y border-outline-variant">
          <table className="w-full min-w-[58rem] text-left text-sm">
            <thead className="bg-surface-container-low text-xs text-on-surface-variant">
              <tr>
                <th scope="col" className="px-3 py-3 font-medium">
                  Temuan / kontrol
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Maker
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Periode
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Tanggal periksa
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Target
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium">
                  Aging
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {openQuery.isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-on-surface-variant">
                    <span className="inline-flex items-center gap-2">
                      <LoaderCircle className="animate-spin" aria-hidden="true" size={16} />
                      Memuat tindak lanjut...
                    </span>
                  </td>
                </tr>
              ) : filteredFollowUps.length ? (
                filteredFollowUps.map((entry) => {
                  const days = getAgingDays(entry.tanggal_periksa, today);
                  const isOverdue =
                    entry.target_date !== null && entry.target_date < today;
                  return (
                    <tr key={entry.id} className="align-top transition-colors hover:bg-surface-container-low">
                      <td className="max-w-md px-3 py-3">
                        <p className="font-mono text-xs font-medium text-primary">
                          {entry.kode_kontrol}
                        </p>
                        <p className="mt-1 line-clamp-2 text-sm text-on-surface">
                          {entry.pokok_temuan}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <p>{entry.nama_maker || "Belum diisi"}</p>
                        {entry.nik_maker && (
                          <p className="mt-1 font-mono text-[11px] text-on-surface-variant">
                            {entry.nik_maker}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs">
                        {entry.periode_bulan.slice(0, 7)}
                      </td>
                      <td className="px-3 py-3 text-xs">
                        {formatDashboardDate(entry.tanggal_periksa)}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`text-xs ${isOverdue ? "font-medium text-error" : "text-on-surface-variant"}`}
                        >
                          {formatDashboardDate(entry.target_date)}
                          {isOverdue && (
                            <span className="mt-1 block">Lewat target</span>
                          )}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-sm px-2 py-1 font-mono text-xs ${
                            days > 60
                              ? "bg-error-container text-on-error-container"
                              : days > 30
                                ? "bg-secondary-container text-on-secondary-container"
                                : "bg-surface-container text-on-surface-variant"
                          }`}
                        >
                          <Clock3 aria-hidden="true" size={13} />
                          {days} hari
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <Link
                          href={`/kkp?periode=${encodeURIComponent(entry.periode_bulan.slice(0, 7))}`}
                          className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-xs font-medium text-primary hover:bg-secondary-container focus-visible:outline-2 focus-visible:outline-primary"
                        >
                          Kertas Kerja
                          <ArrowRight aria-hidden="true" size={13} />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <p className="font-medium text-on-surface">
                      {openFollowUps.length
                        ? "Tidak ada temuan sesuai filter aging."
                        : "Tidak ada temuan Open lintas periode."}
                    </p>
                    <p className="mt-1 text-sm text-on-surface-variant">
                      {openFollowUps.length
                        ? "Pilih filter aging lain untuk melihat tindak lanjut."
                        : "Semua tindak lanjut sudah Closed atau belum ada temuan Open."}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}

function MetricCard({
  label,
  value,
  detail,
  loading,
  alert = false,
}: {
  label: string;
  value: number;
  detail: string;
  loading: boolean;
  alert?: boolean;
}) {
  const display = useCountUp(value, !loading);
  return (
    <section className="flex min-h-40 flex-col justify-between border border-outline-variant bg-surface-container-lowest px-5 py-5 transition duration-200 hover:-translate-y-0.5 hover:border-outline hover:shadow-sm">
      <p className="text-sm text-on-surface-variant">{label}</p>
      <div className="mt-4">
        <p
          className={`font-display text-3xl font-semibold ${alert ? "text-error" : "text-on-surface"}`}
        >
          {loading ? "—" : display}
        </p>
        <p className="mt-1 text-xs leading-5 text-on-surface-variant">{detail}</p>
      </div>
    </section>
  );
}
