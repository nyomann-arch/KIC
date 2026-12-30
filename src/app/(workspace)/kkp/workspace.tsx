"use client";

import {
  CheckSquare,
  ClipboardList,
  LoaderCircle,
  Plus,
  Search,
  Square,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  useCallback,
  useDeferredValue,
  useMemo,
  useState,
} from "react";
import { ConfirmAction } from "@/components/confirm-action";
import { monthDate } from "@/lib/dates";
import { createClient } from "@/lib/supabase/client";
import { SelectField } from "@/components/select-field";
import type {
  KkpEntry,
  KkpEntryList,
  KkpStatus,
  ErSampleItem,
  MasterControl,
} from "@/lib/kic-types";
import { useMasterData } from "@/app/(workspace)/providers";
import {
  kkpEntriesQueryKey,
  kkpEntryDetailQueryKey,
  toEntryList,
  useKkpEntries,
} from "@/lib/use-kkp-entries";
import {
  createMonthlyDraft,
  markEntriesNihil,
} from "./actions";
import {
  FeedbackBanner,
  StatusBadge,
  statusOptions,
  statuses,
  type Feedback,
} from "./kkp-ui";

const EntryDrawer = dynamic(
  () => import("./entry-drawer").then((module) => module.EntryDrawer),
  {
    loading: () => (
      <div
        role="status"
        className="fixed inset-0 z-50 flex justify-end bg-on-background/35"
      >
        <div className="flex h-full w-full max-w-2xl items-center justify-center border-l border-outline-variant bg-surface">
          <span className="inline-flex items-center gap-2 text-sm text-on-surface-variant">
            <LoaderCircle className="animate-spin" aria-hidden="true" size={16} />
            Memuat formulir pemeriksaan...
          </span>
        </div>
      </div>
    ),
  },
);

const emptyEntries: KkpEntryList[] = [];
const emptyControls: MasterControl[] = [];

async function loadErSamples(period: string): Promise<ErSampleItem[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("er_sample_items")
    .select(
      "id, user_id, import_id, periode_bulan, raw_kode_er, kode_kontrol, jenis_er_sumber, kode_kantor, temuan_er, transaksi_er",
    )
    .eq("periode_bulan", monthDate(period))
    .order("kode_kontrol");
  if (error) throw new Error("Referensi Sampel ER gagal dimuat.");
  return data;
}

export function KertasKerjaWorkspace({ period }: { period: string }) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua status");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [editingEntry, setEditingEntry] = useState<KkpEntryList | null | undefined>();
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [isCreatingDraft, setIsCreatingDraft] = useState(false);
  const [isMarkingNihil, setIsMarkingNihil] = useState(false);
  const [confirmMarkNihil, setConfirmMarkNihil] = useState(false);
  const closeDrawer = useCallback(() => setEditingEntry(undefined), []);
  const { data: masterData, error: masterError, isLoading: masterLoading } =
    useMasterData();
  const entriesQuery = useKkpEntries(period);
  const erSamplesQuery = useQuery({
    queryKey: ["er-samples", period],
    queryFn: () => loadErSamples(period),
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const entries = entriesQuery.data ?? emptyEntries;
  const deferredSearch = useDeferredValue(search);
  const erSamplesByCode = useMemo(
    () =>
      new Map(
        (erSamplesQuery.data ?? []).map((item) => [
          item.kode_kontrol,
          item,
        ]),
      ),
    [erSamplesQuery.data],
  );
  const controls = masterData?.controls ?? emptyControls;
  const controlsByCode = useMemo(
    () => new Map(controls.map((control) => [control.kode, control])),
    [controls],
  );
  const filteredEntries = useMemo(() => {
    const term = deferredSearch.trim().toLocaleLowerCase("id");
    return entries.filter((entry) => {
      if (statusFilter !== "Semua status" && entry.status !== statusFilter) {
        return false;
      }
      if (!term) return true;
      const control = controlsByCode.get(entry.kode_kontrol);
      return [
        entry.kode_kontrol,
        entry.nik_maker ?? "",
        entry.nama_maker ?? "",
        control?.sub_proses ?? "",
      ].some((value) => value.toLocaleLowerCase("id").includes(term));
    });
  }, [controlsByCode, deferredSearch, entries, statusFilter]);
  const selectableEntries = useMemo(
    () =>
      filteredEntries.filter(
        (entry) => entry.status === "Nihil" || entry.status === "N/A",
      ),
    [filteredEntries],
  );
  const eligibleIds = useMemo(
    () => selectableEntries.map((entry) => entry.id),
    [selectableEntries],
  );
  const allSelected = useMemo(
    () => eligibleIds.length > 0 && eligibleIds.every((id) => selectedIds.has(id)),
    [eligibleIds, selectedIds],
  );
  const countByStatus = useMemo(() => {
    const counts: Record<KkpStatus, number> = {
      Nihil: 0,
      "N/A": 0,
      Open: 0,
      Closed: 0,
    };
    for (const entry of entries) counts[entry.status] += 1;
    return counts;
  }, [entries]);
  const profile = masterData?.profile;
  const employees = masterData?.employees ?? [];
  const riskNames = masterData?.riskNames ?? [];
  const lookups = masterData?.lookups ?? [];

  async function handleCreateDraft() {
    setFeedback(null);
    setIsCreatingDraft(true);
    try {
      const result = await createMonthlyDraft(period);
      if (!result.ok) {
        setFeedback({ kind: "error", message: result.message });
        return;
      }
      queryClient.setQueryData<KkpEntryList[]>(
        kkpEntriesQueryKey(period),
        (current) => [
          ...(current ?? []),
          ...result.data.map(toEntryList),
        ],
      );
      setFeedback({ kind: "success", message: result.message });
    } catch (error) {
      setFeedback({
        kind: "error",
        message:
          error instanceof Error
            ? `Draf gagal dibuat: ${error.message}`
            : "Draf gagal dibuat karena layanan tidak dapat dihubungi.",
      });
    } finally {
      setIsCreatingDraft(false);
    }
  }

  async function handleMarkNihil() {
    const ids = eligibleIds.filter((id) => selectedIds.has(id));
    if (!ids.length) return;
    setConfirmMarkNihil(false);
    const idsToUpdate = new Set(ids);
    setFeedback(null);
    setIsMarkingNihil(true);
    const queryKey = kkpEntriesQueryKey(period);
    const previous = queryClient.getQueryData<KkpEntryList[]>(queryKey);

    queryClient.setQueryData<KkpEntryList[]>(queryKey, (current) =>
      current?.map((entry) =>
        idsToUpdate.has(entry.id)
          ? {
              ...entry,
              status: "Nihil" as const,
              jumlah_temuan: 0,
              pokok_temuan: "NIHIL",
              criteria: null,
              analisa_penyebab: null,
              usulan_perbaikan: null,
              tanggapan_agreed_action: null,
              target_date: null,
            }
          : entry,
      ),
    );

    try {
      const result = await markEntriesNihil(period, ids);
      if (!result.ok) {
        queryClient.setQueryData(queryKey, previous);
        setFeedback({ kind: "error", message: result.message });
        return;
      }
      queryClient.setQueryData<KkpEntryList[]>(queryKey, (current) => {
        const updatedById = new Map(
          result.data.map((entry) => [entry.id, toEntryList(entry)]),
        );
        const previousById = new Map(
          (previous ?? []).map((entry) => [entry.id, entry]),
        );
        return current?.map(
          (entry) =>
            updatedById.get(entry.id) ??
            (idsToUpdate.has(entry.id)
              ? previousById.get(entry.id) ?? entry
              : entry),
        );
      });
      setSelectedIds(new Set());
      setFeedback({ kind: "success", message: result.message });
    } catch (error) {
      queryClient.setQueryData(queryKey, previous);
      setFeedback({
        kind: "error",
        message:
          error instanceof Error
            ? `Pembaruan Nihil gagal: ${error.message}`
            : "Pembaruan Nihil gagal karena layanan tidak dapat dihubungi.",
      });
    } finally {
      setIsMarkingNihil(false);
    }
  }

  function handleSaved(entry: KkpEntry) {
    const listEntry = toEntryList(entry);
    queryClient.setQueryData<KkpEntryList[]>(kkpEntriesQueryKey(period), (current) => {
      const rows = current ?? [];
      const exists = rows.some((item) => item.id === entry.id);
      return exists
        ? rows.map((item) => (item.id === entry.id ? listEntry : item))
        : [...rows, listEntry].sort(
            (a, b) =>
              a.kode_kontrol.localeCompare(b.kode_kontrol) ||
              (a.nik_maker ?? "").localeCompare(b.nik_maker ?? ""),
          );
    });
    queryClient.setQueryData(kkpEntryDetailQueryKey(entry.id), entry);
    setEditingEntry(undefined);
    setFeedback({ kind: "success", message: "Baris KKP berhasil disimpan." });
  }

  function handleDeleted(id: string) {
    queryClient.setQueryData<KkpEntryList[]>(kkpEntriesQueryKey(period), (current) =>
      (current ?? []).filter((item) => item.id !== id),
    );
    queryClient.removeQueries({ queryKey: kkpEntryDetailQueryKey(id) });
    setSelectedIds((current) => {
      if (!current.has(id)) return current;
      const next = new Set(current);
      next.delete(id);
      return next;
    });
    setEditingEntry(undefined);
    setFeedback({ kind: "success", message: "Baris KKP berhasil dihapus." });
  }

  return (
    <section className="max-w-7xl">
      <div className="flex flex-col justify-between gap-5 border-b border-outline-variant pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-secondary">
            Ruang kerja audit · {period}
          </p>
          <h1 className="mt-3 font-display text-display-lg-mobile text-on-surface sm:text-display-lg">
            Kertas Kerja
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-on-surface-variant">
            Checklist pemeriksaan bulanan dan input temuan pada satu ruang
            kerja.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCreateDraft}
            disabled={isCreatingDraft || entriesQuery.isLoading || masterLoading}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-outline-variant bg-surface-container-lowest px-4 text-sm font-medium text-on-surface transition-colors hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-60"
          >
            {isCreatingDraft ? (
              <LoaderCircle className="animate-spin" aria-hidden="true" size={16} />
            ) : (
              <ClipboardList aria-hidden="true" size={16} />
            )}
            Buat Draf Bulan Ini
          </button>
          <button
            type="button"
            onClick={() => {
              setFeedback(null);
              setEditingEntry(null);
            }}
            disabled={!profile || !controls.length}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-on-primary transition-colors hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus aria-hidden="true" size={17} />
            Tambah Pemeriksaan
          </button>
        </div>
      </div>

      <FeedbackBanner feedback={feedback} />

      {masterError && (
        <p
          role="alert"
          className="mt-5 rounded-md border border-error/30 bg-error-container px-4 py-3 text-sm text-on-error-container"
        >
          Master data gagal dimuat. Pastikan profil dan seed Supabase tersedia.
        </p>
      )}
      {entriesQuery.error && (
        <p
          role="alert"
          className="mt-5 rounded-md border border-error/30 bg-error-container px-4 py-3 text-sm text-on-error-container"
        >
          Daftar kertas kerja gagal dimuat. Periksa koneksi dan policy RLS
          Supabase.
        </p>
      )}
      {erSamplesQuery.error && (
        <p
          role="alert"
          className="mt-5 rounded-md border border-error/30 bg-error-container px-4 py-3 text-sm text-on-error-container"
        >
          Referensi Sampel ER gagal dimuat. Periksa koneksi dan policy RLS
          Supabase.
        </p>
      )}

      <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden border border-outline-variant bg-outline-variant sm:grid-cols-4">
        {statuses.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() =>
              setStatusFilter(
                statusFilter === status ? "Semua status" : status,
              )
            }
            aria-pressed={statusFilter === status}
            className={`flex min-h-20 items-center justify-between gap-3 bg-surface px-4 text-left transition-colors hover:bg-surface-container-low ${
              statusFilter === status ? "ring-2 ring-inset ring-primary" : ""
            }`}
          >
            <span className="text-sm text-on-surface-variant">{status}</span>
            <span className="font-mono text-xl font-medium text-on-surface">
              {countByStatus[status]}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-3 border-y border-outline-variant bg-surface-container-low px-3 py-3 sm:flex-row sm:items-center">
        <label className="relative min-w-0 flex-1 sm:max-w-md">
          <span className="sr-only">Cari kode kontrol atau Maker</span>
          <Search
            aria-hidden="true"
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari KODE / Maker"
            className="min-h-10 w-full rounded-md border border-outline-variant bg-surface-container-lowest pl-9 pr-3 text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-on-surface-variant">
          <span className="sr-only">Filter status</span>
          <SelectField
            value={statusFilter}
            ariaLabel="Filter status"
            placeholder="Semua status"
            options={[
              { value: "Semua status", label: "Semua status" },
              ...statusOptions,
            ]}
            onValueChange={setStatusFilter}
          />
        </label>
        <span className="font-mono text-xs text-on-surface-variant">
          {filteredEntries.length} dari {entries.length} baris
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex min-h-10 items-center gap-2 px-2 text-sm text-on-surface-variant">
          <input
            type="checkbox"
            checked={allSelected}
            disabled={eligibleIds.length === 0}
            onChange={() =>
              setSelectedIds((current) => {
                const next = new Set(current);
                if (allSelected) eligibleIds.forEach((id) => next.delete(id));
                else eligibleIds.forEach((id) => next.add(id));
                return next;
              })
            }
            className="size-4 accent-primary"
          />
          Pilih baris Nihil / N/A
        </label>
        <button
          type="button"
          onClick={() => setConfirmMarkNihil(true)}
          disabled={
            isMarkingNihil ||
            !eligibleIds.some((id) => selectedIds.has(id))
          }
          className="inline-flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-medium text-primary transition-colors hover:bg-secondary-container focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isMarkingNihil ? (
            <LoaderCircle className="animate-spin" aria-hidden="true" size={16} />
          ) : (
            <CheckSquare aria-hidden="true" size={16} />
          )}
          Tandai Nihil
          {selectedIds.size > 0 && ` (${selectedIds.size})`}
        </button>
      </div>

      {confirmMarkNihil && (
        <div className="mt-3">
          <ConfirmAction
            message={`Tandai ${eligibleIds.filter((id) => selectedIds.has(id)).length} baris sebagai Nihil?`}
            confirmLabel="Ya, tandai Nihil"
            cancelLabel="Batal"
            busy={isMarkingNihil}
            busyLabel="Menandai..."
            onConfirm={() => void handleMarkNihil()}
            onCancel={() => setConfirmMarkNihil(false)}
          />
        </div>
      )}

      <div className="table-scroll mt-2 border-y border-outline-variant">
        <table className="w-full min-w-[58rem] text-left text-sm">
          <thead className="bg-surface-container-low text-xs text-on-surface-variant">
            <tr>
              <th scope="col" className="w-12 px-3 py-3">
                <span className="sr-only">Pilih baris</span>
              </th>
              <th scope="col" className="px-3 py-3 font-medium">
                Kode / sub-proses
              </th>
              <th scope="col" className="px-3 py-3 font-medium">
                Maker
              </th>
              <th scope="col" className="px-3 py-3 text-right font-medium">
                Sampel
              </th>
              <th scope="col" className="px-3 py-3 text-right font-medium">
                Temuan
              </th>
              <th scope="col" className="px-3 py-3 font-medium">
                Status
              </th>
              <th scope="col" className="px-3 py-3 text-right font-medium">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {entriesQuery.isLoading || masterLoading ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-12 text-center text-sm text-on-surface-variant"
                >
                  <span className="inline-flex items-center gap-2">
                    <LoaderCircle
                      className="animate-spin"
                      aria-hidden="true"
                      size={16}
                    />
                    Memuat checklist {period}...
                  </span>
                </td>
              </tr>
            ) : filteredEntries.length ? (
              filteredEntries.map((entry) => {
                const control = controlsByCode.get(entry.kode_kontrol);
                const erSample = erSamplesByCode.get(entry.kode_kontrol);
                const selectable =
                  entry.status === "Nihil" || entry.status === "N/A";
                const checked = selectedIds.has(entry.id);
                return (
                  <tr
                    key={entry.id}
                    className="align-top transition-colors hover:bg-surface-container-low"
                  >
                    <td className="px-3 py-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={!selectable}
                        aria-label={`Pilih ${entry.kode_kontrol} ${
                          entry.nama_maker ?? "tanpa Maker"
                        }`}
                        onChange={() =>
                          setSelectedIds((current) => {
                            const next = new Set(current);
                            if (checked) next.delete(entry.id);
                            else next.add(entry.id);
                            return next;
                          })
                        }
                        className="size-4 accent-primary disabled:opacity-30"
                      />
                    </td>
                    <td className="max-w-sm px-3 py-3">
                      <p className="font-mono text-xs font-medium text-primary">
                        {entry.kode_kontrol}
                      </p>
                      <p className="mt-1 line-clamp-2 text-sm text-on-surface">
                        {control?.sub_proses ?? "Kontrol tidak ditemukan"}
                      </p>
                      {erSample && (
                        <p
                          className={`mt-2 inline-flex rounded-sm px-2 py-1 font-mono text-[10px] ${
                            erSample.temuan_er > 0 || erSample.transaksi_er > 0
                              ? "bg-status-open-bg text-status-open-text"
                              : "bg-surface-container text-on-surface-variant"
                          }`}
                          title={`Sampel ER ${erSample.jenis_er_sumber ?? ""}`.trim()}
                        >
                          ER Alert: {erSample.temuan_er} temuan |{" "}
                          {erSample.transaksi_er} transaksi
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <p>{entry.nama_maker || "Belum diisi"}</p>
                      {entry.nik_maker && (
                        <p className="mt-1 font-mono text-[11px] text-on-surface-variant">
                          {entry.nik_maker}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs">
                      {entry.realisasi_sample}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs">
                      {entry.jumlah_temuan}
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={entry.status} />
                    </td>
                    <td className="px-3 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setEditingEntry(entry)}
                        className="min-h-9 rounded-md px-3 text-xs font-medium text-primary hover:bg-secondary-container focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        Inspeksi
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={7} className="px-4 py-14 text-center">
                  <div className="mx-auto flex max-w-md flex-col items-center">
                    <Square
                      aria-hidden="true"
                      size={24}
                      className="text-outline"
                    />
                    <p className="mt-3 font-medium text-on-surface">
                      {entries.length
                        ? "Tidak ada baris yang cocok."
                        : "Belum ada checklist untuk periode ini."}
                    </p>
                    <p className="mt-1 text-sm leading-6 text-on-surface-variant">
                      {entries.length
                        ? "Ubah filter status atau kata pencarian."
                        : "Buat draf dari pasangan kontrol dan Maker periode sebelumnya, atau tambahkan pemeriksaan baru."}
                    </p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editingEntry !== undefined && profile && (
        <EntryDrawer
          key={editingEntry?.id ?? "new-entry"}
          period={period}
          entry={editingEntry}
          profile={profile}
          controls={controls}
          riskNames={riskNames}
          employees={employees}
          lookups={lookups}
          onClose={closeDrawer}
          onSaved={handleSaved}
          onDeleted={handleDeleted}
        />
      )}
    </section>
  );
}
