"use client";

import { LoaderCircle, Trash2, X } from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { DateField } from "@/components/date-field";
import { SelectField } from "@/components/select-field";
import { jakartaDate } from "@/lib/dates";
import type {
  AuditorProfile,
  KkpEntry,
  KkpEntryList,
  KkpStatus,
  MasterControl,
  MasterEmployee,
  MasterLookupOption,
  MasterRiskName,
} from "@/lib/kic-types";
import { useKkpEntryDetail } from "@/lib/use-kkp-entries";
import { deleteKkpEntry, saveKkpEntry } from "./actions";
import { FeedbackBanner, statusOptions, type Feedback } from "./kkp-ui";

const findingCriteriaOptions = ["Signifikan", "Critical", "Administratif"].map(
  (option) => ({ value: option, label: option }),
);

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

function emptyForm(
  profile: AuditorProfile,
  firstControl: MasterControl | undefined,
): EntryForm {
  return {
    kode_kontrol: firstControl?.kode ?? "",
    tanggal_periksa: jakartaDate(),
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

function EntryDrawerForm({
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
  const activeControlOptions = useMemo(
    () =>
      controls
        .filter((control) => control.is_active)
        .map((control) => ({
          value: control.kode,
          label: `${control.kode} · ${control.sub_proses}`,
        })),
    [controls],
  );
  const selectedControl = useMemo(
    () => controls.find((control) => control.kode === form.kode_kontrol),
    [controls, form.kode_kontrol],
  );
  const controlRiskOptions = useMemo(
    () =>
      riskNames
        .filter((risk) => risk.kode === form.kode_kontrol)
        .map((risk) => ({ value: risk.risk_name, label: risk.risk_name })),
    [form.kode_kontrol, riskNames],
  );
  const criteriaOptions = useMemo(
    () =>
      lookups
        .filter((lookup) => lookup.kategori === "kriteria")
        .map((lookup) => ({ value: lookup.nilai, label: lookup.nilai })),
    [lookups],
  );
  const riskOptions = useMemo(
    () =>
      lookups
        .filter((lookup) => lookup.kategori === "risiko")
        .map((lookup) => ({ value: lookup.nilai, label: lookup.nilai })),
    [lookups],
  );
  const rootCauses = useMemo(
    () =>
      lookups
        .filter((lookup) => lookup.kategori === "penyebab")
        .map((lookup) => ({ value: lookup.nilai, label: lookup.nilai })),
    [lookups],
  );
  const employeeNames = useMemo(
    () =>
      new Map(employees.map((employee) => [employee.nik, employee.nama])),
    [employees],
  );
  const makerNiks = useMemo(() => {
    const niks = employees
      .filter((employee) => employee.is_active)
      .map((employee) => employee.nik);
    if (form.nik_maker && !employeeNames.has(form.nik_maker)) {
      niks.push(form.nik_maker);
    }
    return Array.from(new Set(niks));
  }, [employees, employeeNames, form.nik_maker]);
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
    setForm((current) => ({
      ...current,
      nik_maker: nik,
      nama_maker:
        employeeNames.get(nik) ?? (nik ? current.nama_maker : ""),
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
    if (!form.tanggal_periksa) {
      setFeedback({
        kind: "error",
        message: "Tanggal periksa wajib diisi.",
      });
      return;
    }
    if (form.status === "Closed" && !form.tanggal_closed) {
      setFeedback({
        kind: "error",
        message: "Tanggal closed wajib diisi untuk status Closed.",
      });
      return;
    }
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
        className="drawer-panel flex h-full w-full max-w-2xl flex-col overflow-hidden border-l border-outline-variant bg-surface shadow-2xl"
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
                  <SelectField
                    value={form.kode_kontrol}
                    required
                    searchable
                    placeholder="Pilih kode kontrol"
                    onValueChange={(value) => {
                      const control = controls.find(
                        (item) => item.kode === value,
                      );
                      setForm((current) => ({
                        ...current,
                        kode_kontrol: value,
                        risk_name: "",
                        realisasi_sample:
                          control && /^\d+$/.test(control.min_sampel ?? "")
                            ? control.min_sampel!
                            : current.realisasi_sample,
                      }));
                    }}
                    options={activeControlOptions}
                  />
                  {selectedControl && (
                    <span className="text-xs text-on-surface-variant">
                      {selectedControl.proses} · {selectedControl.unit}
                    </span>
                  )}
                </Field>
                <Field label="Tanggal periksa" required>
                  <DateField
                    required
                    value={form.tanggal_periksa}
                    onValueChange={(value) =>
                      update("tanggal_periksa", value)
                    }
                    className={inputClass}
                  />
                </Field>
                <Field label="Status" required>
                  <SelectField
                    value={form.status}
                    required
                    placeholder="Pilih status"
                    options={statusOptions}
                    onValueChange={(value) => {
                      const status = value as KkpStatus;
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
                  />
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
                    {makerNiks.map((nik) => (
                      <option key={nik} value={nik}>
                        {employeeNames.get(nik) ?? form.nama_maker}
                      </option>
                    ))}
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
                    <SelectField
                      value={form.risk_name}
                      placeholder="Pilih risk name"
                      options={controlRiskOptions}
                      onValueChange={(value) =>
                        update("risk_name", value)
                      }
                    />
                  </Field>
                  <Field label="Criteria (underlying)">
                    <SelectField
                      value={form.criteria}
                      placeholder="Pilih criteria"
                      options={criteriaOptions}
                      onValueChange={(value) => update("criteria", value)}
                    />
                  </Field>
                  <Field label="Risiko">
                    <SelectField
                      value={form.risiko}
                      placeholder="Pilih risiko"
                      options={riskOptions}
                      onValueChange={(value) => update("risiko", value)}
                    />
                  </Field>
                  <Field label="Kategori penyebab">
                    <SelectField
                      value={form.analisa_penyebab_kat}
                      placeholder="Pilih kategori penyebab"
                      options={rootCauses}
                      onValueChange={(value) => {
                        update("analisa_penyebab_kat", value);
                        update("analisa_penyebab", "");
                      }}
                    />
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
                    <DateField
                      value={form.target_date}
                      onValueChange={(value) =>
                        update("target_date", value)
                      }
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Kriteria temuan">
                    <SelectField
                      value={form.kriteria_temuan}
                      placeholder="Pilih kriteria"
                      options={findingCriteriaOptions}
                      onValueChange={(value) =>
                        update("kriteria_temuan", value)
                      }
                    />
                  </Field>
                  <Field label="Tanggal closed">
                    <DateField
                      value={form.tanggal_closed}
                      min={form.tanggal_periksa}
                      required={form.status === "Closed"}
                      onValueChange={(value) =>
                        update("tanggal_closed", value)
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

export function EntryDrawer({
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
  entry: KkpEntryList | null;
  profile: AuditorProfile;
  controls: MasterControl[];
  riskNames: MasterRiskName[];
  employees: MasterEmployee[];
  lookups: MasterLookupOption[];
  onClose: () => void;
  onSaved: (entry: KkpEntry) => void;
  onDeleted: (id: string) => void;
}) {
  const detailQuery = useKkpEntryDetail(entry?.id ?? null);

  if (entry === null) {
    return (
      <EntryDrawerForm
        period={period}
        entry={null}
        profile={profile}
        controls={controls}
        riskNames={riskNames}
        employees={employees}
        lookups={lookups}
        onClose={onClose}
        onSaved={onSaved}
        onDeleted={onDeleted}
      />
    );
  }

  if (detailQuery.isLoading) {
    return (
      <div className="fixed inset-0 z-50 flex justify-end bg-on-background/35">
        <div className="flex h-full w-full max-w-2xl items-center justify-center border-l border-outline-variant bg-surface">
          <span className="inline-flex items-center gap-2 text-sm text-on-surface-variant">
            <LoaderCircle className="animate-spin" aria-hidden="true" size={16} />
            Memuat detail pemeriksaan...
          </span>
        </div>
      </div>
    );
  }

  if (detailQuery.error || !detailQuery.data) {
    return (
      <div className="fixed inset-0 z-50 flex justify-end bg-on-background/35">
        <div className="flex h-full w-full max-w-2xl flex-col items-center justify-center gap-4 border-l border-outline-variant bg-surface px-6 text-center">
          <p role="alert" className="text-sm text-on-error-container">
            Detail baris gagal dimuat. Periksa koneksi Supabase.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-md border border-outline-variant px-4 text-sm text-on-surface-variant hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary"
          >
            Tutup
          </button>
        </div>
      </div>
    );
  }

  return (
    <EntryDrawerForm
      key={detailQuery.data.id}
      period={period}
      entry={detailQuery.data}
      profile={profile}
      controls={controls}
      riskNames={riskNames}
      employees={employees}
      lookups={lookups}
      onClose={onClose}
      onSaved={onSaved}
      onDeleted={onDeleted}
    />
  );
}
