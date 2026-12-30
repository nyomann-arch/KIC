"use client";


import {
  BookOpen,
  Download,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { localDateStamp } from "@/lib/dates";
import { fetchAllPages } from "@/lib/fetch-all";
import {
  createBranchEmployee,
  deleteBranchEmployee,
  saveAuditorProfile,
  updateBranchEmployee,
} from "./actions";
import { ConfirmAction } from "@/components/confirm-action";
import { useMasterData } from "@/app/(workspace)/providers";
import type {
  AuditorProfile,
  MasterControl,
  MasterEmployee,
  MasterLookupOption,
  MasterRiskName,
} from "@/lib/kic-types";
import { createClient } from "@/lib/supabase/client";

type ProfileFields = Omit<AuditorProfile, "user_id">;
type SettingsTab = "profile" | "employees" | "controls" | "lookups";
type Feedback = { kind: "success" | "error"; message: string };

const emptyEmployees: MasterEmployee[] = [];
const emptyControls: MasterControl[] = [];
const emptyRiskNames: MasterRiskName[] = [];
const emptyLookups: MasterLookupOption[] = [];

const tabs: Array<{
  id: SettingsTab;
  label: string;
  Icon: typeof UserRound;
}> = [
  { id: "profile", label: "Profil", Icon: UserRound },
  { id: "employees", label: "Pegawai Lokal", Icon: Users },
  { id: "controls", label: "Kamus Kontrol", Icon: BookOpen },
  { id: "lookups", label: "Kamus Lookup", Icon: BookOpen },
];

function profileFields(profile: AuditorProfile | null): ProfileFields {
  return {
    nik_bic: profile?.nik_bic ?? "",
    nama_bic: profile?.nama_bic ?? "",
    kode_cabang: profile?.kode_cabang ?? "",
    nama_cabang: profile?.nama_cabang ?? "",
    area: profile?.area ?? "",
    default_bosm: profile?.default_bosm ?? "",
    default_bm: profile?.default_bm ?? "",
    default_ricm: profile?.default_ricm ?? "",
  };
}

function FeedbackMessage({ feedback }: { feedback: Feedback | null }) {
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

function FormField({
  name,
  label,
  value,
  onChange,
  required = false,
  help,
}: {
  name: keyof ProfileFields;
  label: string;
  value: string;
  onChange: (name: keyof ProfileFields, value: string) => void;
  required?: boolean;
  help?: string;
}) {
  return (
    <label className="grid gap-1.5 text-sm text-on-surface">
      <span className="font-medium">
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </span>
      <input
        name={name}
        value={value}
        required={required}
        maxLength={
          name === "nik_bic" ? 30 : name === "kode_cabang" ? 20 : 120
        }
        onChange={(event) => onChange(name, event.target.value)}
        className="min-h-11 rounded-md border border-outline-variant bg-surface-container-lowest px-3 text-sm text-on-surface outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
      />
      {help && <span className="text-xs text-on-surface-variant">{help}</span>}
    </label>
  );
}

export function SettingsClient({
  profile,
  userId,
}: {
  profile: AuditorProfile | null;
  userId: string;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const masterData = useMasterData();
  const employees = useMemo(
    () =>
      (masterData.data?.employees ?? emptyEmployees).filter(
        (employee) => employee.is_branch_local,
      ),
    [masterData.data?.employees],
  );
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
  const [profileForm, setProfileForm] = useState(() => profileFields(profile));
  const [profileFeedback, setProfileFeedback] = useState<Feedback | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [hasProfile, setHasProfile] = useState(profile !== null);
  const [employeeNik, setEmployeeNik] = useState("");
  const [employeeName, setEmployeeName] = useState("");
  const [editingNik, setEditingNik] = useState<string | null>(null);
  const [pendingDeleteNik, setPendingDeleteNik] = useState<string | null>(null);
  const [isDeletingEmployee, setIsDeletingEmployee] = useState(false);
  const [employeeFeedback, setEmployeeFeedback] = useState<Feedback | null>(
    null,
  );
  const [isSavingEmployee, setIsSavingEmployee] = useState(false);
  const [controlSearch, setControlSearch] = useState("");
  const [lookupSearch, setLookupSearch] = useState("");
  const [backupFeedback, setBackupFeedback] = useState<Feedback | null>(null);
  const [isDownloadingBackup, setIsDownloadingBackup] = useState(false);

  function updateProfileField(name: keyof ProfileFields, value: string) {
    setProfileForm((current) => ({ ...current, [name]: value }));
  }

  async function submitProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileFeedback(null);
    setIsSavingProfile(true);

    try {
      const result = await saveAuditorProfile(profileForm);
      if (!result.ok) {
        setProfileFeedback({ kind: "error", message: result.message });
        return;
      }

      setProfileForm({
        ...result.data,
        default_bosm: result.data.default_bosm ?? "",
        default_bm: result.data.default_bm ?? "",
        default_ricm: result.data.default_ricm ?? "",
      });
      setHasProfile(true);
      setProfileFeedback({ kind: "success", message: result.message });
      await queryClient.invalidateQueries({ queryKey: ["master-data"] });
      router.refresh();
      if (!profile) router.replace("/kkp");
    } catch (error) {
      setProfileFeedback({
        kind: "error",
        message:
          error instanceof Error
            ? `Profil gagal disimpan: ${error.message}`
            : "Profil gagal disimpan karena layanan tidak dapat dihubungi.",
      });
    } finally {
      setIsSavingProfile(false);
    }
  }

  function resetEmployeeForm() {
    setEmployeeNik("");
    setEmployeeName("");
    setEditingNik(null);
  }

  async function submitEmployee(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEmployeeFeedback(null);
    setIsSavingEmployee(true);

    try {
      const result = editingNik
        ? await updateBranchEmployee(editingNik, employeeName)
        : await createBranchEmployee({
            nik: employeeNik,
            nama: employeeName,
          });
      if (!result.ok) {
        setEmployeeFeedback({ kind: "error", message: result.message });
        return;
      }

      setEmployeeFeedback({ kind: "success", message: result.message });
      resetEmployeeForm();
      await queryClient.invalidateQueries({ queryKey: ["master-data"] });
    } catch (error) {
      setEmployeeFeedback({
        kind: "error",
        message:
          error instanceof Error
            ? `Data pegawai gagal disimpan: ${error.message}`
            : "Data pegawai gagal disimpan karena layanan tidak dapat dihubungi.",
      });
    } finally {
      setIsSavingEmployee(false);
    }
  }

  async function removeEmployee(employee: MasterEmployee) {
    setPendingDeleteNik(employee.nik);
  }

  async function confirmRemoveEmployee() {
    const employee = employees.find((item) => item.nik === pendingDeleteNik);
    if (!employee) {
      setPendingDeleteNik(null);
      return;
    }

    setEmployeeFeedback(null);
    setIsDeletingEmployee(true);
    try {
      const result = await deleteBranchEmployee(employee.nik);
      if (!result.ok) {
        setEmployeeFeedback({ kind: "error", message: result.message });
        return;
      }
      setEmployeeFeedback({ kind: "success", message: result.message });
      setPendingDeleteNik(null);
      if (editingNik === employee.nik) resetEmployeeForm();
      await queryClient.invalidateQueries({ queryKey: ["master-data"] });
    } catch (error) {
      setEmployeeFeedback({
        kind: "error",
        message:
          error instanceof Error
            ? `Pegawai gagal dihapus: ${error.message}`
            : "Pegawai gagal dihapus karena layanan tidak dapat dihubungi.",
      });
    } finally {
      setIsDeletingEmployee(false);
    }
  }

  async function downloadBackup() {
    setBackupFeedback(null);
    setIsDownloadingBackup(true);

    try {
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError) throw new Error("Sesi auditor gagal diverifikasi.");
      if (!user || user.id !== userId) {
        throw new Error("Sesi auditor tidak valid. Silakan masuk kembali.");
      }

      const [
        profileResult,
        controls,
        riskNames,
        employees,
        lookups,
        entries,
        imports,
        items,
      ] = await Promise.all([
        supabase
          .from("auditor_profile")
          .select("*")
          .eq("user_id", user.id)
          .single(),
        fetchAllPages<MasterControl>((from, to) =>
          supabase
            .from("master_controls")
            .select("*")
            .order("kode")
            .range(from, to),
        ),
        fetchAllPages<MasterRiskName>((from, to) =>
          supabase
            .from("master_control_risk_names")
            .select("*")
            .order("id")
            .range(from, to),
        ),
        fetchAllPages<MasterEmployee>((from, to) =>
          supabase
            .from("master_employees")
            .select("*")
            .order("nik")
            .range(from, to),
        ),
        fetchAllPages<MasterLookupOption>((from, to) =>
          supabase
            .from("master_lookup_options")
            .select("*")
            .order("id")
            .range(from, to),
        ),
        fetchAllPages<Record<string, unknown>>((from, to) =>
          supabase
            .from("kkp_entries")
            .select("*")
            .eq("user_id", user.id)
            .order("id")
            .range(from, to),
        ),
        fetchAllPages<Record<string, unknown>>((from, to) =>
          supabase
            .from("er_sample_imports")
            .select("*")
            .eq("user_id", user.id)
            .order("id")
            .range(from, to),
        ),
        fetchAllPages<Record<string, unknown>>((from, to) =>
          supabase
            .from("er_sample_items")
            .select("*")
            .eq("user_id", user.id)
            .order("id")
            .range(from, to),
        ),
      ]);

      if (profileResult.error) {
        throw new Error("Profil cabang gagal disertakan dalam backup.");
      }

      const backup = {
        format: "KIC backup",
        version: 1,
        exported_at: new Date().toISOString(),
        auditor_profile: profileResult.data,
        master_controls: controls,
        master_control_risk_names: riskNames,
        master_employees: employees,
        master_lookup_options: lookups,
        kkp_entries: entries,
        er_sample_imports: imports,
        er_sample_items: items,
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], {
        type: "application/json;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `kic-backup-${localDateStamp()}.json`;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setBackupFeedback({
        kind: "success",
        message: "Backup JSON lengkap berhasil disiapkan.",
      });
    } catch (error) {
      setBackupFeedback({
        kind: "error",
        message:
          error instanceof Error
            ? `Backup gagal dibuat: ${error.message}`
            : "Backup gagal dibuat karena layanan tidak dapat dihubungi.",
      });
    } finally {
      setIsDownloadingBackup(false);
    }
  }

  const controls = masterData.data?.controls ?? emptyControls;
  const riskNames = masterData.data?.riskNames ?? emptyRiskNames;
  const lookups = masterData.data?.lookups ?? emptyLookups;
  const riskNamesByCode = useMemo(() => {
    const map = new Map<string, MasterRiskName[]>();
    for (const risk of riskNames) {
      const list = map.get(risk.kode);
      if (list) list.push(risk);
      else map.set(risk.kode, [risk]);
    }
    return map;
  }, [riskNames]);
  const controlTerm = controlSearch.trim().toLocaleLowerCase("id");
  const filteredControls = useMemo(() => {
    if (!controlTerm) return controls;
    return controls.filter((control) => {
      const riskTexts = (riskNamesByCode.get(control.kode) ?? []).map(
        (risk) => risk.risk_name,
      );
      return [
        control.kode,
        control.proses,
        control.sub_proses,
        control.unit,
        ...riskTexts,
      ].some((value) => value?.toLocaleLowerCase("id").includes(controlTerm));
    });
  }, [controls, controlTerm, riskNamesByCode]);
  const lookupTerm = lookupSearch.trim().toLocaleLowerCase("id");
  const filteredLookups = useMemo(
    () =>
      lookups.filter((lookup) =>
        [lookup.kategori, lookup.nilai, lookup.parent ?? ""].some((value) =>
          value.toLocaleLowerCase("id").includes(lookupTerm),
        ),
      ),
    [lookups, lookupTerm],
  );

  return (
    <section className="max-w-6xl">
      <div className="flex flex-col justify-between gap-5 border-b border-outline-variant pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-secondary">
            Konfigurasi auditor
          </p>
          <h1 className="mt-3 font-display text-display-lg-mobile text-on-surface sm:text-display-lg">
            Profil &amp; Kamus
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-on-surface-variant">
            Kelola identitas cabang, pegawai lokal, dan referensi pemeriksaan
            untuk ruang kerja KIC.
          </p>
        </div>
        <button
          type="button"
          onClick={downloadBackup}
          disabled={isDownloadingBackup || !hasProfile}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-on-primary transition-colors hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isDownloadingBackup ? (
            <LoaderCircle className="animate-spin" aria-hidden="true" size={17} />
          ) : (
            <Download aria-hidden="true" size={17} />
          )}
          {isDownloadingBackup ? "Menyiapkan backup..." : "Unduh Backup JSON"}
        </button>
      </div>
      <FeedbackMessage feedback={backupFeedback} />

      <div className="mt-7 overflow-x-auto border-b border-outline-variant">
        <nav aria-label="Bagian profil dan kamus" className="flex min-w-max gap-1">
          {tabs.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              disabled={!hasProfile && id !== "profile"}
              onClick={() => setActiveTab(id)}
              aria-current={activeTab === id ? "page" : undefined}
              className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-4 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40 ${
                activeTab === id
                  ? "border-primary font-medium text-primary"
                  : "border-transparent text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <Icon aria-hidden="true" size={16} />
              {label}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === "profile" && (
        <section className="mt-7 max-w-4xl">
          <div>
            <h2 className="font-display text-headline-md text-on-surface">
              Profil default cabang
            </h2>
            <p className="mt-2 text-sm leading-6 text-on-surface-variant">
              {profile
                ? "Perubahan disimpan sebagai default untuk pengisian kertas kerja dan konfirmasi berikutnya."
                : "Lengkapi profil auditor untuk membuka ruang kerja KIC. Data cabang yang telah tersimpan akan otomatis terisi saat profil diedit."}
            </p>
          </div>
          <form onSubmit={submitProfile} className="mt-6">
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField
                name="nik_bic"
                label="NIK BIC"
                value={profileForm.nik_bic}
                required
                onChange={updateProfileField}
              />
              <FormField
                name="nama_bic"
                label="Nama BIC"
                value={profileForm.nama_bic}
                required
                onChange={updateProfileField}
              />
              <FormField
                name="kode_cabang"
                label="Kode cabang"
                value={profileForm.kode_cabang}
                required
                onChange={updateProfileField}
                help="Disimpan sebagai teks agar format dan nol di depan tetap terjaga."
              />
              <FormField
                name="nama_cabang"
                label="Nama cabang"
                value={profileForm.nama_cabang}
                required
                onChange={updateProfileField}
              />
              <FormField
                name="area"
                label="Area"
                value={profileForm.area}
                required
                onChange={updateProfileField}
              />
              <FormField
                name="default_bosm"
                label="Default BOSM"
                value={profileForm.default_bosm ?? ""}
                onChange={updateProfileField}
              />
              <FormField
                name="default_bm"
                label="Default BM"
                value={profileForm.default_bm ?? ""}
                onChange={updateProfileField}
              />
              <FormField
                name="default_ricm"
                label="Default RICM"
                value={profileForm.default_ricm ?? ""}
                onChange={updateProfileField}
              />
            </div>
            <FeedbackMessage feedback={profileFeedback} />
            <button
              type="submit"
              disabled={isSavingProfile}
              className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-on-primary transition-colors hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-60"
            >
              {isSavingProfile && (
                <LoaderCircle
                  className="animate-spin"
                  aria-hidden="true"
                  size={17}
                />
              )}
              {isSavingProfile ? "Menyimpan..." : "Simpan Profil"}
            </button>
          </form>
        </section>
      )}

      {activeTab === "employees" && (
        <section className="mt-7">
          <div>
            <h2 className="font-display text-headline-md text-on-surface">
              Pegawai lokal cabang
            </h2>
            <p className="mt-2 text-sm leading-6 text-on-surface-variant">
              Daftar ini membantu memilih Maker saat mengisi kertas kerja.
              Pegawai dari master nasional tidak dapat diubah dari sini.
            </p>
          </div>

          <form
            onSubmit={submitEmployee}
            className="mt-5 grid gap-4 rounded-md border border-outline-variant bg-surface-container-low p-4 sm:grid-cols-[minmax(10rem,0.7fr)_minmax(14rem,1.3fr)_auto_auto] sm:items-end"
          >
            <label className="grid gap-1.5 text-sm text-on-surface">
              <span className="font-medium">NIK pegawai</span>
              <input
                value={employeeNik}
                onChange={(event) => setEmployeeNik(event.target.value)}
                required
                maxLength={30}
                readOnly={editingNik !== null}
                className="min-h-11 rounded-md border border-outline-variant bg-surface-container-lowest px-3 font-mono text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 read-only:bg-surface-container"
              />
            </label>
            <label className="grid gap-1.5 text-sm text-on-surface">
              <span className="font-medium">Nama pegawai</span>
              <input
                value={employeeName}
                onChange={(event) => setEmployeeName(event.target.value)}
                required
                maxLength={120}
                className="min-h-11 rounded-md border border-outline-variant bg-surface-container-lowest px-3 text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
              />
            </label>
            <button
              type="submit"
              disabled={isSavingEmployee}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
            >
              {isSavingEmployee ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" size={16} />
              ) : editingNik ? (
                <Pencil aria-hidden="true" size={16} />
              ) : (
                <Plus aria-hidden="true" size={17} />
              )}
              {editingNik ? "Simpan" : "Tambah"}
            </button>
            {editingNik && (
              <button
                type="button"
                onClick={resetEmployeeForm}
                className="min-h-11 rounded-md border border-outline-variant px-4 text-sm text-on-surface-variant hover:bg-surface-container-highest focus-visible:outline-2 focus-visible:outline-primary"
              >
                Batal
              </button>
            )}
          </form>
          <FeedbackMessage feedback={employeeFeedback} />

          {masterData.error ? (
            <p role="alert" className="mt-5 text-sm text-error">
              Data pegawai gagal dimuat. Periksa koneksi dan policy Supabase.
            </p>
          ) : masterData.isLoading ? (
            <p role="status" className="mt-5 text-sm text-on-surface-variant">
              Memuat daftar pegawai lokal...
            </p>
          ) : (
            <div className="table-scroll mt-5 border-y border-outline-variant">
              <table className="w-full min-w-[36rem] text-left text-sm">
                <thead className="bg-surface-container-low text-xs text-on-surface-variant">
                  <tr>
                    <th scope="col" className="px-3 py-3 font-medium">
                      NIK
                    </th>
                    <th scope="col" className="px-3 py-3 font-medium">
                      Nama pegawai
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
                  {employees.map((employee) => (
                    <tr key={employee.nik}>
                      <td className="px-3 py-3 font-mono text-xs">
                        {employee.nik}
                      </td>
                      <td className="px-3 py-3">{employee.nama}</td>
                      <td className="px-3 py-3 text-xs">
                        {employee.is_active ? "Aktif" : "Nonaktif"}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            aria-label={`Edit ${employee.nama}`}
                            onClick={() => {
                              setEditingNik(employee.nik);
                              setEmployeeNik(employee.nik);
                              setEmployeeName(employee.nama);
                              setEmployeeFeedback(null);
                            }}
                            className="grid size-9 place-items-center rounded-md text-on-surface-variant hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary"
                          >
                            <Pencil aria-hidden="true" size={16} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${employee.nama}`}
                            onClick={() => removeEmployee(employee)}
                            className="grid size-9 place-items-center rounded-md text-error hover:bg-error-container focus-visible:outline-2 focus-visible:outline-primary"
                          >
                            <Trash2 aria-hidden="true" size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {employees.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-3 py-8 text-center text-sm text-on-surface-variant"
                      >
                        Belum ada pegawai lokal. Tambahkan pegawai melalui form
                        di atas.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              <p className="px-3 py-3 font-mono text-xs text-on-surface-variant">
                {employees.length} pegawai lokal
              </p>
            </div>
          )}
          {pendingDeleteNik && (
            <div className="mt-3">
              <ConfirmAction
                message={`Hapus ${employees.find((employee) => employee.nik === pendingDeleteNik)?.nama ?? "pegawai ini"} dari daftar pegawai lokal?`}
                confirmLabel="Ya, hapus"
                cancelLabel="Batal"
                busy={isDeletingEmployee}
                busyLabel="Menghapus..."
                destructive
                onConfirm={() => void confirmRemoveEmployee()}
                onCancel={() => setPendingDeleteNik(null)}
              />
            </div>
          )}
        </section>
      )}

      {activeTab === "controls" && (
        <section className="mt-7">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-headline-md text-on-surface">
                Kamus kontrol &amp; risk name
              </h2>
              <p className="mt-2 text-sm text-on-surface-variant">
                Referensi ini hanya-baca dan mengikuti master yang disiapkan
                untuk auditor.
              </p>
            </div>
            <label className="relative block sm:w-80">
              <span className="sr-only">Cari kode, proses, unit, atau risk name</span>
              <Search
                aria-hidden="true"
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
              />
              <input
                value={controlSearch}
                onChange={(event) => setControlSearch(event.target.value)}
                placeholder="Cari kontrol atau risk name"
                className="min-h-11 w-full rounded-md border border-outline-variant bg-surface-container-lowest pl-9 pr-3 text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
              />
            </label>
          </div>
          {masterData.error ? (
            <p role="alert" className="mt-5 text-sm text-error">
              Kamus kontrol gagal dimuat. Periksa koneksi dan policy Supabase.
            </p>
          ) : masterData.isLoading ? (
            <p role="status" className="mt-5 text-sm text-on-surface-variant">
              Memuat kamus kontrol...
            </p>
          ) : (
            <div className="table-scroll mt-5 border-y border-outline-variant">
              <table className="w-full min-w-[54rem] text-left text-sm">
                <thead className="bg-surface-container-low text-xs text-on-surface-variant">
                  <tr>
                    <th scope="col" className="px-3 py-3 font-medium">
                      Kode / risk name
                    </th>
                    <th scope="col" className="px-3 py-3 font-medium">
                      Proses / sub-proses
                    </th>
                    <th scope="col" className="px-3 py-3 font-medium">
                      Unit
                    </th>
                    <th scope="col" className="px-3 py-3 font-medium">
                      Cakupan
                    </th>
                    <th scope="col" className="px-3 py-3 font-medium">
                      Risk name
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {filteredControls.map((control) => {
                    const controlRisks = riskNames.filter(
                      (risk) => risk.kode === control.kode,
                    );
                    return (
                      <tr key={control.kode} className="align-top">
                        <td className="px-3 py-3 font-mono text-xs">
                          {control.kode}
                        </td>
                        <td className="max-w-sm px-3 py-3">
                          <p>{control.proses}</p>
                          <p className="mt-1 text-xs text-on-surface-variant">
                            {control.sub_proses}
                          </p>
                        </td>
                        <td className="px-3 py-3">{control.unit}</td>
                        <td className="px-3 py-3">{control.cakupan}</td>
                        <td className="min-w-64 px-3 py-3">
                          {controlRisks.length ? (
                            <details>
                              <summary className="cursor-pointer text-xs text-primary focus-visible:outline-2 focus-visible:outline-primary">
                                Lihat {controlRisks.length} risk name
                              </summary>
                              <ul className="mt-2 grid gap-2 text-xs leading-5 text-on-surface-variant">
                                {controlRisks.map((risk) => (
                                  <li key={risk.id}>
                                    {risk.risk_name}
                                    {risk.key_process && (
                                      <span className="mt-0.5 block font-mono text-[11px]">
                                        {risk.key_process}
                                      </span>
                                    )}
                                  </li>
                                ))}
                              </ul>
                            </details>
                          ) : (
                            <span className="text-xs text-on-surface-variant">
                              Belum ada risk name
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredControls.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-3 py-8 text-center text-sm text-on-surface-variant"
                      >
                        Tidak ada kontrol yang cocok dengan pencarian.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              <p className="px-3 py-3 font-mono text-xs text-on-surface-variant">
                {filteredControls.length} dari {controls.length} kontrol ·{" "}
                {riskNames.length} risk name
              </p>
            </div>
          )}
        </section>
      )}

      {activeTab === "lookups" && (
        <LookupDictionary
          lookups={filteredLookups}
          total={lookups.length}
          search={lookupSearch}
          onSearch={setLookupSearch}
          isLoading={masterData.isLoading}
          hasError={masterData.error !== null}
        />
      )}
    </section>
  );
}

function LookupDictionary({
  lookups,
  total,
  search,
  onSearch,
  isLoading,
  hasError,
}: {
  lookups: MasterLookupOption[];
  total: number;
  search: string;
  onSearch: (value: string) => void;
  isLoading: boolean;
  hasError: boolean;
}) {
  const categories = Array.from(new Set(lookups.map((item) => item.kategori)));

  return (
    <section className="mt-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-headline-md text-on-surface">
            Kamus lookup
          </h2>
          <p className="mt-2 text-sm text-on-surface-variant">
            Nilai pilihan untuk kriteria, risiko, penyebab, dan administrasi.
          </p>
        </div>
        <label className="relative block sm:w-80">
          <span className="sr-only">Cari kategori, nilai, atau parent lookup</span>
          <Search
            aria-hidden="true"
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
          />
          <input
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Cari kategori atau nilai"
            className="min-h-11 w-full rounded-md border border-outline-variant bg-surface-container-lowest pl-9 pr-3 text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
          />
        </label>
      </div>

      {hasError ? (
        <p role="alert" className="mt-5 text-sm text-error">
          Kamus lookup gagal dimuat. Periksa koneksi dan policy Supabase.
        </p>
      ) : isLoading ? (
        <p role="status" className="mt-5 text-sm text-on-surface-variant">
          Memuat kamus lookup...
        </p>
      ) : (
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          {categories.map((category) => {
            const options = lookups.filter(
              (lookup) => lookup.kategori === category,
            );
            return (
              <section
                key={category}
                className="border-y border-outline-variant"
              >
                <div className="flex items-baseline justify-between gap-3 bg-surface-container-low px-3 py-3">
                  <h3 className="font-mono text-sm font-medium text-on-surface">
                    {category}
                  </h3>
                  <span className="font-mono text-xs text-on-surface-variant">
                    {options.length}
                  </span>
                </div>
                <ul className="divide-y divide-outline-variant">
                  {options.map((option) => (
                    <li
                      key={option.id}
                      className="flex items-start justify-between gap-4 px-3 py-3 text-sm"
                    >
                      <span>{option.nilai}</span>
                      {option.parent && (
                        <span className="shrink-0 text-right text-xs text-on-surface-variant">
                          {option.parent}
                        </span>
                      )}
                    </li>
                  ))}
                  {options.length === 0 && (
                    <li className="px-3 py-5 text-sm text-on-surface-variant">
                      Tidak ada nilai yang cocok.
                    </li>
                  )}
                </ul>
              </section>
            );
          })}
          {categories.length === 0 && (
            <p className="text-sm text-on-surface-variant">
              Tidak ada lookup yang cocok dengan pencarian.
            </p>
          )}
        </div>
      )}
      {!isLoading && !hasError && (
        <p className="mt-4 font-mono text-xs text-on-surface-variant">
          {lookups.length} dari {total} nilai lookup
        </p>
      )}
    </section>
  );
}
