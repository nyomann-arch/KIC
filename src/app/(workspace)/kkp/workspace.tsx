"use client";

import {
  AlertCircle,
  Check,
  CheckSquare,
  ClipboardList,
  LoaderCircle,
  Plus,
  Search,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { createClient } from "@/lib/supabase/client";
import type {
  AuditorProfile,
  KkpEntry,
  KkpStatus,
  ErSampleItem,
  MasterControl,
  MasterEmployee,
  MasterLookupOption,
  MasterRiskName,
} from "@/lib/kic-types";
import { useMasterData } from "@/app/(workspace)/providers";
import {
  createMonthlyDraft,
  deleteKkpEntry,
  markEntriesNihil,
  saveKkpEntry,
} from "./actions";

const statuses: KkpStatus[] = ["Nihil", "N/A", "Open", "Closed"];
const emptyEntries: KkpEntry[] = [];
const emptyControls: MasterControl[] = [];

const statusStyles: Record<KkpStatus, string> = {
  Nihil: "bg-status-nihil-bg text-status-nihil-text",
  "N/A": "bg-status-na-bg text-status-na-text",
  Open: "bg-status-open-bg text-status-open-text",
  Closed: "bg-status-closed-bg text-status-closed-text",
};

type Feedback = { kind: "success" | "error"; message: string };

type EntryForm = {
  kode_kontrol: string;
  tanggal_periksa: string;
  nik_maker: string;
  nama_maker: string;
  bosm_os_oo: string;
  bm: string;
  realisasi_sample: string;
  jumlah_temuan: string;
  status: KkpStatus;
  pokok_temuan: string;
  nomor_kartu: string;
  criteria: string;
  analisa_penyebab_kat: string;
  analisa_penyebab: string;
  usulan_perbaikan: string;
  tanggapan_agreed_action: string;
  target_date: string;
  tanggal_closed: string;
  kriteria_temuan: string;
  risiko: string;
  risk_name: string;
  remarks: string;
  link_bukti: string;
};

function localDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function emptyForm(
  profile: AuditorProfile,
  firstControl: MasterControl | undefined,
): EntryForm {
  return {
    kode_kontrol: firstControl?.kode ?? "",
    tanggal_periksa: localDate(),
    nik_maker: "",
    nama_maker: "",
    bosm_os_oo: profile.default_bosm ?? "",
    bm: profile.default_bm ?? "",
    realisasi_sample: firstControl?.min_sampel
      ? /^\d+$/.test(firstControl.min_sampel)
        ? firstControl.min_sampel
        : "0"
      : "0",
    jumlah_temuan: "0",
    status: "Nihil",
    pokok_temuan: "NIHIL",
    nomor_kartu: "",
    criteria: "",
    analisa_penyebab_kat: "",
    analisa_penyebab: "",
    usulan_perbaikan: "",
    tanggapan_agreed_action: "",
    target_date: "",
    tanggal_closed: "",
    kriteria_temuan: "",
    risiko: "",
    risk_name: "",
    remarks: "",
    link_bukti: "",
  };
}

function fromEntry(entry: KkpEntry): EntryForm {
  return {
    kode_kontrol: entry.kode_kontrol,
    tanggal_periksa: entry.tanggal_periksa,
    nik_maker: entry.nik_maker ?? "",
    nama_maker: entry.nama_maker ?? "",
    bosm_os_oo: entry.bosm_os_oo ?? "",
    bm: entry.bm ?? "",
    realisasi_sample: String(entry.realisasi_sample),
    jumlah_temuan: String(entry.jumlah_temuan),
    status: entry.status,
    pokok_temuan: entry.pokok_temuan,
    nomor_kartu: entry.nomor_kartu ?? "",
    criteria: entry.criteria ?? "",
    analisa_penyebab_kat: entry.analisa_penyebab_kat ?? "",
    analisa_penyebab: entry.analisa_penyebab ?? "",
    usulan_perbaikan: entry.usulan_perbaikan ?? "",
    tanggapan_agreed_action: entry.tanggapan_agreed_action ?? "",
    target_date: entry.target_date ?? "",
    tanggal_closed: entry.tanggal_closed ?? "",
    kriteria_temuan: entry.kriteria_temuan ?? "",
    risiko: entry.risiko ?? "",
    risk_name: entry.risk_name ?? "",
    remarks: entry.remarks ?? "",
    link_bukti: entry.link_bukti ?? "",
  };
}

async function loadEntries(period: string): Promise<KkpEntry[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("kkp_entries")
    .select("*")
    .eq("periode_bulan", `${period}-01`)
    .order("kode_kontrol")
    .order("nik_maker");
  if (error) throw new Error("Daftar kertas kerja gagal dimuat.");
  return data;
}

async function loadErSamples(period: string): Promise<ErSampleItem[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("er_sample_items")
    .select(
      "id, user_id, import_id, periode_bulan, raw_kode_er, kode_kontrol, jenis_er_sumber, kode_kantor, temuan_er, transaksi_er",
    )
    .eq("periode_bulan", `${period}-01`)
    .order("kode_kontrol");
  if (error) throw new Error("Referensi Sampel ER gagal dimuat.");
  return data;
}

function StatusBadge({ status }: { status: KkpStatus }) {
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

function FeedbackBanner({ feedback }: { feedback: Feedback | null }) {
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

function Field({
  label,
  children,
  required = false,
  className = "",
}: {
  label: string;
  children: ReactNode;
  required?: boolean;
  className?: string;
}) {
  return (
    <label className={`grid gap-1.5 text-sm text-on-surface ${className}`}>
      <span className="font-medium">
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </span>
      {children}
    </label>
  );
}

const inputClass =
  "min-h-10 w-full rounded-md border border-outline-variant bg-surface-container-lowest px-3 text-sm text-on-surface outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20";

function EntryDrawer({
  period,
  entry,
  profile,
  controls,
  riskNames,
  employees,
  lookups,
  onClose,
  onSaved,
  onDeleted,
}: {
  period: string;
  entry: KkpEntry | null;
  profile: AuditorProfile;
  controls: MasterControl[];
  riskNames: MasterRiskName[];
  employees: MasterEmployee[];
  lookups: MasterLookupOption[];
  onClose: () => void;
  onSaved: (entry: KkpEntry) => void;
  onDeleted: (id: string) => void;
}) {
  const [form, setForm] = useState(() =>
    entry
      ? fromEntry(entry)
      : emptyForm(
          profile,
          controls.find((control) => control.is_active),
        ),
  );
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const activeControls = controls.filter((control) => control.is_active);
  const selectedControl = controls.find(
    (control) => control.kode === form.kode_kontrol,
  );
  const controlRisks = riskNames.filter((risk) => risk.kode === form.kode_kontrol);
  const lookupCategory = (category: string) =>
    lookups
      .filter((lookup) => lookup.kategori === category)
      .map((lookup) => lookup.nilai);
  const rootCauses = lookupCategory("penyebab");
  const makerNiks = Array.from(
    new Set(
      employees
        .filter((employee) => employee.is_active)
        .map((employee) => employee.nik)
        .concat(form.nik_maker && !employees.some((employee) => employee.nik === form.nik_maker) ? [form.nik_maker] : []),
    ),
  );
  const isCardControl =
    selectedControl?.statis_dinamis?.toLocaleLowerCase("id") === "kartu";

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    closeButtonRef.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [onClose]);

  function update<K extends keyof EntryForm>(key: K, value: EntryForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateMakerNik(nik: string) {
    const employee = employees.find((item) => item.nik === nik);
    setForm((current) => ({
      ...current,
      nik_maker: nik,
      nama_maker: employee?.nama ?? (nik ? current.nama_maker : ""),
    }));
  }

  async function handleDelete() {
    if (!entry) return;
    setFeedback(null);
    setIsDeleting(true);
    try {
      const result = await deleteKkpEntry(period, entry.id);
      if (!result.ok) {
        setFeedback({ kind: "error", message: result.message });
        setConfirmDelete(false);
        return;
      }
      onDeleted(result.data.id);
    } catch (error) {
      setFeedback({
        kind: "error",
        message:
          error instanceof Error
            ? `Baris gagal dihapus: ${error.message}`
            : "Baris gagal dihapus karena layanan tidak dapat dihubungi.",
      });
      setConfirmDelete(false);
    } finally {
      setIsDeleting(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    setIsSaving(true);
    try {
      const result = await saveKkpEntry(period, entry?.id ?? null, {
        ...form,
        nik_maker: form.nik_maker || null,
        nama_maker: form.nama_maker || null,
        bosm_os_oo: form.bosm_os_oo || null,
        bm: form.bm || null,
        realisasi_sample: Number(form.realisasi_sample),
        jumlah_temuan: Number(form.jumlah_temuan),
        nomor_kartu: form.nomor_kartu || null,
        criteria: form.criteria || null,
        analisa_penyebab_kat: form.analisa_penyebab_kat || null,
        analisa_penyebab: form.analisa_penyebab || null,
        usulan_perbaikan: form.usulan_perbaikan || null,
        tanggapan_agreed_action: form.tanggapan_agreed_action || null,
        target_date: form.target_date || null,
        tanggal_closed: form.tanggal_closed || null,
        kriteria_temuan: form.kriteria_temuan || null,
        risiko: form.risiko || null,
        risk_name: form.risk_name || null,
        remarks: form.remarks || null,
        link_bukti: form.link_bukti || null,
      });
      if (!result.ok) {
        setFeedback({ kind: "error", message: result.message });
        return;
      }
      onSaved(result.data);
    } catch (error) {
      setFeedback({
        kind: "error",
        message:
          error instanceof Error
            ? `Baris KKP gagal disimpan: ${error.message}`
            : "Baris KKP gagal disimpan karena layanan tidak dapat dihubungi.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-on-background/35"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="entry-drawer-title"
        onKeyDown={(event) => {
          if (event.key !== "Tab") return;
          const focusable = event.currentTarget.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]',
          );
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }}
        className="flex h-full w-full max-w-2xl flex-col overflow-hidden border-l border-outline-variant bg-surface shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-outline-variant px-5 py-5 sm:px-7">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-secondary">
              Periode {period}
            </p>
            <h2
              id="entry-drawer-title"
              className="mt-2 font-display text-headline-md text-on-surface"
            >
              {entry ? "Perbarui baris pemeriksaan" : "Tambah pemeriksaan"}
            </h2>
          </div>
          <button
            type="button"
            ref={closeButtonRef}
            onClick={onClose}
            aria-label="Tutup form pemeriksaan"
            className="grid size-10 shrink-0 place-items-center rounded-md text-on-surface-variant hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X aria-hidden="true" size={19} />
          </button>
        </header>

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-7 overflow-y-auto px-5 py-6 sm:px-7">
            <section>
              <h3 className="font-display text-title-md text-on-surface">
                Pemeriksaan
              </h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Kode kontrol" required className="sm:col-span-2">
                  <select
                    value={form.kode_kontrol}
                    required
                    onChange={(event) => {
                      const control = controls.find(
                        (item) => item.kode === event.target.value,
                      );
                      setForm((current) => ({
                        ...current,
                        kode_kontrol: event.target.value,
                        risk_name: "",
                        realisasi_sample:
                          control && /^\d+$/.test(control.min_sampel ?? "")
                            ? control.min_sampel!
                            : current.realisasi_sample,
                      }));
                    }}
                    className={inputClass}
                  >
                    {activeControls.map((control) => (
                      <option key={control.kode} value={control.kode}>
                        {control.kode} · {control.sub_proses}
                      </option>
                    ))}
                  </select>
                  {selectedControl && (
                    <span className="text-xs text-on-surface-variant">
                      {selectedControl.proses} · {selectedControl.unit}
                    </span>
                  )}
                </Field>
                <Field label="Tanggal periksa" required>
                  <input
                    type="date"
                    required
                    value={form.tanggal_periksa}
                    onChange={(event) =>
                      update("tanggal_periksa", event.target.value)
                    }
                    className={inputClass}
                  />
                </Field>
                <Field label="Status" required>
                  <select
                    value={form.status}
                    onChange={(event) => {
                      const status = event.target.value as KkpStatus;
                      setForm((current) => ({
                        ...current,
                        status,
                        jumlah_temuan:
                          status === "Nihil" || status === "N/A"
                            ? "0"
                            : current.jumlah_temuan,
                        realisasi_sample: status === "N/A" ? "0" : current.realisasi_sample,
                        pokok_temuan:
                          status === "Nihil"
                            ? "NIHIL"
                            : status === "N/A"
                              ? "NIHIL"
                              : current.pokok_temuan === "NIHIL"
                                ? ""
                                : current.pokok_temuan,
                        nomor_kartu:
                          status === "Nihil" || status === "N/A"
                            ? ""
                            : current.nomor_kartu,
                        criteria:
                          status === "Nihil" || status === "N/A"
                            ? ""
                            : current.criteria,
                        analisa_penyebab_kat:
                          status === "Nihil" || status === "N/A"
                            ? ""
                            : current.analisa_penyebab_kat,
                        analisa_penyebab:
                          status === "Nihil" || status === "N/A"
                            ? ""
                            : current.analisa_penyebab,
                        usulan_perbaikan:
                          status === "Nihil" || status === "N/A"
                            ? ""
                            : current.usulan_perbaikan,
                        tanggapan_agreed_action:
                          status === "Nihil" || status === "N/A"
                            ? ""
                            : current.tanggapan_agreed_action,
                        target_date:
                          status === "Nihil" || status === "N/A"
                            ? ""
                            : current.target_date,
                        tanggal_closed:
                          status === "Nihil" || status === "N/A"
                            ? ""
                            : current.tanggal_closed,
                        kriteria_temuan:
                          status === "Nihil" || status === "N/A"
                            ? ""
                            : current.kriteria_temuan,
                        risiko:
                          status === "Nihil" || status === "N/A"
                            ? ""
                            : current.risiko,
                        risk_name:
                          status === "Nihil" || status === "N/A"
                            ? ""
                            : current.risk_name,
                        remarks:
                          status === "Nihil" || status === "N/A"
                            ? ""
                            : current.remarks,
                        link_bukti:
                          status === "Nihil" || status === "N/A"
                            ? ""
                            : current.link_bukti,
                      }));
                    }}
                    className={inputClass}
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="NIK Maker">
                  <input
                    list="kkp-employees"
                    value={form.nik_maker}
                    onChange={(event) => updateMakerNik(event.target.value)}
                    maxLength={30}
                    className={`${inputClass} font-mono`}
                  />
                  <datalist id="kkp-employees">
                    {makerNiks.map((nik) => {
                      const employee = employees.find((item) => item.nik === nik);
                      return (
                        <option key={nik} value={nik}>
                          {employee?.nama ?? form.nama_maker}
                        </option>
                      );
                    })}
                  </datalist>
                </Field>
                <Field label="Nama Maker">
                  <input
                    value={form.nama_maker}
                    onChange={(event) => update("nama_maker", event.target.value)}
                    maxLength={120}
                    className={inputClass}
                  />
                </Field>
                <Field label="BOSM / OS / OO">
                  <input
                    value={form.bosm_os_oo}
                    onChange={(event) =>
                      update("bosm_os_oo", event.target.value)
                    }
                    maxLength={120}
                    className={inputClass}
                  />
                </Field>
                <Field label="BM">
                  <input
                    value={form.bm}
                    onChange={(event) => update("bm", event.target.value)}
                    maxLength={120}
                    className={inputClass}
                  />
                </Field>
                <Field label="Realisasi sampel" required>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={form.realisasi_sample}
                    disabled={form.status === "N/A"}
                    onChange={(event) =>
                      update("realisasi_sample", event.target.value)
                    }
                    className={inputClass}
                  />
                </Field>
                <Field label="Jumlah temuan" required>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={form.jumlah_temuan}
                    disabled={form.status === "Nihil" || form.status === "N/A"}
                    onChange={(event) =>
                      update("jumlah_temuan", event.target.value)
                    }
                    className={inputClass}
                  />
                </Field>
              </div>
            </section>

            {(form.status === "Open" || form.status === "Closed") && (
              <section>
                <h3 className="font-display text-title-md text-on-surface">
                  Rincian temuan
                </h3>
                <p className="mt-2 rounded-md border border-secondary/20 bg-secondary-container px-3 py-2 text-xs leading-5 text-on-secondary-container">
                  Masking data nasabah wajib dilakukan. Jangan masukkan nomor
                  rekening, NIK nasabah, nomor kartu lengkap, atau identitas
                  pribadi tanpa masking.
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field label="Pokok temuan" required className="sm:col-span-2">
                    <textarea
                      rows={3}
                      required
                      minLength={8}
                      value={form.pokok_temuan}
                      onChange={(event) =>
                        update("pokok_temuan", event.target.value)
                      }
                      className={`${inputClass} py-2`}
                    />
                  </Field>
                  {isCardControl && (
                    <Field
                      label="Nomor kartu (masked)"
                      className="sm:col-span-2"
                    >
                      <input
                        value={form.nomor_kartu}
                        onChange={(event) =>
                          update("nomor_kartu", event.target.value)
                        }
                        placeholder="Contoh: 1234••••••••5678"
                        maxLength={80}
                        className={inputClass}
                      />
                    </Field>
                  )}
                  <Field label="Risk name" className="sm:col-span-2">
                    <select
                      value={form.risk_name}
                      onChange={(event) =>
                        update("risk_name", event.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="">Pilih risk name</option>
                      {controlRisks.map((risk) => (
                        <option key={risk.id} value={risk.risk_name}>
                          {risk.risk_name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Criteria (underlying)">
                    <select
                      value={form.criteria}
                      onChange={(event) => update("criteria", event.target.value)}
                      className={inputClass}
                    >
                      <option value="">Pilih criteria</option>
                      {lookupCategory("kriteria").map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Risiko">
                    <select
                      value={form.risiko}
                      onChange={(event) => update("risiko", event.target.value)}
                      className={inputClass}
                    >
                      <option value="">Pilih risiko</option>
                      {lookupCategory("risiko").map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Kategori penyebab">
                    <select
                      value={form.analisa_penyebab_kat}
                      onChange={(event) => {
                        update("analisa_penyebab_kat", event.target.value);
                        update("analisa_penyebab", "");
                      }}
                      className={inputClass}
                    >
                      <option value="">Pilih kategori penyebab</option>
                      {rootCauses.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Analisa penyebab" className="sm:col-span-2">
                    <textarea
                      rows={3}
                      value={form.analisa_penyebab}
                      onChange={(event) =>
                        update("analisa_penyebab", event.target.value)
                      }
                      className={`${inputClass} py-2`}
                    />
                  </Field>
                  <Field label="Usulan perbaikan" className="sm:col-span-2">
                    <textarea
                      rows={3}
                      value={form.usulan_perbaikan}
                      onChange={(event) =>
                        update("usulan_perbaikan", event.target.value)
                      }
                      className={`${inputClass} py-2`}
                    />
                  </Field>
                  <Field label="Tanggapan & agreed action" className="sm:col-span-2">
                    <textarea
                      rows={3}
                      value={form.tanggapan_agreed_action}
                      onChange={(event) =>
                        update("tanggapan_agreed_action", event.target.value)
                      }
                      className={`${inputClass} py-2`}
                    />
                  </Field>
                  <Field label="Target date">
                    <input
                      type="date"
                      value={form.target_date}
                      onChange={(event) =>
                        update("target_date", event.target.value)
                      }
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Kriteria temuan">
                    <select
                      value={form.kriteria_temuan}
                      onChange={(event) =>
                        update("kriteria_temuan", event.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="">Pilih kriteria</option>
                      {["Signifikan", "Critical", "Administratif"].map(
                        (option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ),
                      )}
                    </select>
                  </Field>
                  <Field label="Tanggal closed">
                    <input
                      type="date"
                      value={form.tanggal_closed}
                      min={form.tanggal_periksa}
                      required={form.status === "Closed"}
                      onChange={(event) =>
                        update("tanggal_closed", event.target.value)
                      }
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Remarks">
                    <textarea
                      rows={2}
                      value={form.remarks}
                      onChange={(event) => update("remarks", event.target.value)}
                      className={`${inputClass} py-2`}
                    />
                  </Field>
                  <Field label="Link bukti" className="sm:col-span-2">
                    <input
                      type="url"
                      value={form.link_bukti}
                      onChange={(event) =>
                        update("link_bukti", event.target.value)
                      }
                      className={inputClass}
                    />
                  </Field>
                </div>
              </section>
            )}
            <FeedbackBanner feedback={feedback} />
          </div>
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant px-5 py-4 sm:px-7">
            <div>
              {entry &&
                (confirmDelete ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-error">
                      Hapus baris ini?
                    </span>
                    <button
                      type="button"
                      disabled={isDeleting || isSaving}
                      onClick={handleDelete}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-error px-3 text-xs font-medium text-on-error hover:opacity-90 focus-visible:outline-2 focus-visible:outline-error disabled:cursor-wait disabled:opacity-60"
                    >
                      {isDeleting && (
                        <LoaderCircle
                          className="animate-spin"
                          aria-hidden="true"
                          size={14}
                        />
                      )}
                      {isDeleting ? "Menghapus..." : "Ya, hapus"}
                    </button>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => setConfirmDelete(false)}
                      className="min-h-9 rounded-md border border-outline-variant px-3 text-xs text-on-surface-variant hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={isSaving || isDeleting}
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-md border border-error/40 px-3.5 text-sm text-error hover:bg-error-container/60 focus-visible:outline-2 focus-visible:outline-error disabled:opacity-60"
                  >
                    <Trash2 aria-hidden="true" size={16} />
                    Hapus
                  </button>
                ))}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={isDeleting}
                onClick={onClose}
                className="min-h-11 rounded-md border border-outline-variant px-4 text-sm text-on-surface-variant hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving || isDeleting}
                className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-on-primary hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-60"
              >
                {isSaving && (
                  <LoaderCircle
                    className="animate-spin"
                    aria-hidden="true"
                    size={16}
                  />
                )}
                {isSaving ? "Menyimpan..." : "Simpan Pemeriksaan"}
              </button>
            </div>
          </footer>
        </form>
      </section>
    </div>
  );
}

export function KertasKerjaWorkspace({ period }: { period: string }) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua status");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [editingEntry, setEditingEntry] = useState<KkpEntry | null | undefined>();
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [isCreatingDraft, setIsCreatingDraft] = useState(false);
  const [isMarkingNihil, setIsMarkingNihil] = useState(false);
  const drawerTriggerRef = useRef<HTMLButtonElement>(null);
  const closeDrawer = useCallback(() => setEditingEntry(undefined), []);
  const { data: masterData, error: masterError, isLoading: masterLoading } =
    useMasterData();
  const entriesQuery = useQuery({
    queryKey: ["kkp-entries", period],
    queryFn: () => loadEntries(period),
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const erSamplesQuery = useQuery({
    queryKey: ["er-samples", period],
    queryFn: () => loadErSamples(period),
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const entries = entriesQuery.data ?? emptyEntries;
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
    const term = search.trim().toLocaleLowerCase("id");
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
  }, [controlsByCode, entries, search, statusFilter]);
  const selectableEntries = filteredEntries.filter(
    (entry) => entry.status === "Nihil" || entry.status === "N/A",
  );
  const eligibleIds = selectableEntries.map((entry) => entry.id);
  const allSelected =
    eligibleIds.length > 0 && eligibleIds.every((id) => selectedIds.has(id));
  const countByStatus = statuses.reduce(
    (counts, status) => ({
      ...counts,
      [status]: entries.filter((entry) => entry.status === status).length,
    }),
    {} as Record<KkpStatus, number>,
  );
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
      queryClient.setQueryData<KkpEntry[]>(
        ["kkp-entries", period],
        (current) => [...(current ?? []), ...result.data],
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
    setFeedback(null);
    setIsMarkingNihil(true);
    const queryKey = ["kkp-entries", period];
    const previous = queryClient.getQueryData<KkpEntry[]>(queryKey);

    queryClient.setQueryData<KkpEntry[]>(queryKey, (current) =>
      current?.map((entry) =>
        ids.includes(entry.id)
          ? {
              ...entry,
              status: "Nihil",
              jumlah_temuan: 0,
              pokok_temuan: "NIHIL",
              nomor_kartu: null,
              criteria: null,
              analisa_penyebab_kat: null,
              analisa_penyebab: null,
              usulan_perbaikan: null,
              tanggapan_agreed_action: null,
              target_date: null,
              tanggal_closed: null,
              kriteria_temuan: null,
              risiko: null,
              risk_name: null,
              remarks: null,
              link_bukti: null,
              updated_at: new Date().toISOString(),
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
      queryClient.setQueryData<KkpEntry[]>(queryKey, (current) => {
        const updatedById = new Map(result.data.map((entry) => [entry.id, entry]));
        const previousById = new Map(
          (previous ?? []).map((entry) => [entry.id, entry]),
        );
        return current?.map(
          (entry) =>
            updatedById.get(entry.id) ??
            (ids.includes(entry.id)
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
    queryClient.setQueryData<KkpEntry[]>(["kkp-entries", period], (current) => {
      const rows = current ?? [];
      const exists = rows.some((item) => item.id === entry.id);
      return exists
        ? rows.map((item) => (item.id === entry.id ? entry : item))
        : [...rows, entry].sort(
            (a, b) =>
              a.kode_kontrol.localeCompare(b.kode_kontrol) ||
              (a.nik_maker ?? "").localeCompare(b.nik_maker ?? ""),
          );
    });
    setEditingEntry(undefined);
    setFeedback({ kind: "success", message: "Baris KKP berhasil disimpan." });
  }

  function handleDeleted(id: string) {
    queryClient.setQueryData<KkpEntry[]>(["kkp-entries", period], (current) =>
      (current ?? []).filter((item) => item.id !== id),
    );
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
            onClick={(event) => {
              drawerTriggerRef.current = event.currentTarget;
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
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="min-h-10 rounded-md border border-outline-variant bg-surface-container-lowest px-3 text-sm text-on-surface outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
          >
            <option>Semua status</option>
            {statuses.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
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
          onClick={handleMarkNihil}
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

      <div className="mt-2 overflow-x-auto border-y border-outline-variant">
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
                        onClick={(event) => {
                          drawerTriggerRef.current = event.currentTarget;
                          setEditingEntry(entry);
                        }}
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
