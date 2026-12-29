"use client";

import { Download, FileSpreadsheet, LoaderCircle, Upload } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useMasterData } from "@/app/(workspace)/providers";
import type { KkpExportRow } from "@/lib/exportKkpExcel";
import type { ParsedErSampleFile } from "@/lib/parseSampelEr";
import { createClient } from "@/lib/supabase/client";
import { saveErSampleImport } from "../actions";

type Feedback = { kind: "success" | "error"; message: string };

function currentJakartaPeriod() {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}`;
}

async function fetchAllExportRows(period: string): Promise<KkpExportRow[]> {
  const supabase = createClient();
  const rows: KkpExportRow[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from("v_kkp_export")
      .select("*")
      .eq("periode_bulan", `${period}-01`)
      .order("kode_kontrol")
      .order("nik_maker")
      .range(offset, offset + 999);
    if (error) throw new Error("Data KKP gagal dimuat dari Supabase.");

    const page = (data ?? []) as KkpExportRow[];
    rows.push(...page);
    if (page.length < 1000) return rows;
    offset += page.length;
  }
}

export function ExportPanel() {
  const queryClient = useQueryClient();
  const { data: masterData, error: masterError, isLoading: masterLoading } =
    useMasterData();
  const searchParams = useSearchParams();
  const selectedPeriod = searchParams.get("periode");
  const period =
    selectedPeriod && /^\d{4}-(0[1-9]|1[0-2])$/.test(selectedPeriod)
      ? selectedPeriod
      : currentJakartaPeriod();
  const [file, setFile] = useState<File | null>(null);
  const [parsed, setParsed] = useState<ParsedErSampleFile | null>(null);
  const [importFeedback, setImportFeedback] = useState<Feedback | null>(null);
  const [exportFeedback, setExportFeedback] = useState<Feedback | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  async function analyzeFile() {
    if (!file || !masterData) return;
    setImportFeedback(null);
    setParsed(null);
    setIsParsing(true);
    try {
      const { parseSampelErFile } = await import("@/lib/parseSampelEr");
      const result = await parseSampelErFile(
        file,
        masterData.profile.kode_cabang,
        new Set(masterData.controls.map((control) => control.kode)),
      );
      setParsed(result);
      setImportFeedback({
        kind: "success",
        message: `${result.branchRows} baris cabang dari ${result.totalRowsRaw} baris file terbaca; ${result.items.length} kode ER unik siap ditinjau.`,
      });
    } catch (error) {
      setImportFeedback({
        kind: "error",
        message:
          error instanceof Error
            ? error.message
            : "File Sampel ER gagal dibaca.",
      });
    } finally {
      setIsParsing(false);
    }
  }

  async function importFile() {
    if (!file || !parsed || !masterData || !parsed.items.length) return;
    setImportFeedback(null);
    setIsImporting(true);
    try {
      const result = await saveErSampleImport({
        period,
        fileName: file.name,
        totalRowsRaw: parsed.totalRowsRaw,
        branchRows: parsed.branchRows,
        items: parsed.items,
      });
      if (!result.ok) {
        setImportFeedback({ kind: "error", message: result.message });
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["er-samples", period] });
      setImportFeedback({ kind: "success", message: result.message });
      setFile(null);
      setParsed(null);
      const input = document.getElementById(
        "sampel-er-file",
      ) as HTMLInputElement | null;
      if (input) input.value = "";
    } catch (error) {
      setImportFeedback({
        kind: "error",
        message:
          error instanceof Error
            ? `Impor gagal disimpan: ${error.message}`
            : "Impor gagal disimpan karena layanan tidak dapat dihubungi.",
      });
    } finally {
      setIsImporting(false);
    }
  }

  async function downloadWorkbook() {
    setExportFeedback(null);
    setIsExporting(true);
    try {
      const rows = await fetchAllExportRows(period);
      if (!rows.length) {
        setExportFeedback({
          kind: "error",
          message: `Belum ada baris KKP pada periode ${period} untuk diekspor.`,
        });
        return;
      }

      const { createKkpWorkbook } = await import("@/lib/exportKkpExcel");
      const buffer = await createKkpWorkbook(rows);
      const blob = new Blob([new Uint8Array(buffer)], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `KIC_KKP_DETAIL_${masterData?.profile.kode_cabang ?? "cabang"}_${period}.xlsx`;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportFeedback({
        kind: "success",
        message: `${rows.length} baris diekspor ke workbook 35 kolom.`,
      });
    } catch (error) {
      setExportFeedback({
        kind: "error",
        message:
          error instanceof Error
            ? `Export gagal: ${error.message}`
            : "Export gagal karena layanan tidak dapat dihubungi.",
      });
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <section className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,0.8fr)]">
      <section className="border-y border-outline-variant py-5">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-md bg-secondary-container text-on-secondary-container">
            <Upload aria-hidden="true" size={18} />
          </span>
          <div>
            <h2 className="font-display text-headline-md text-on-surface">
              Impor Sampel ER
            </h2>
            <p className="mt-1 text-sm leading-6 text-on-surface-variant">
              Pilih file nasional `.xlsx` atau `.csv`. File dibaca di browser;
              hanya baris kode cabang {masterData?.profile.kode_cabang ?? "auditor"}{" "}
              yang dikirim sebagai referensi, tanpa mengubah input manual KKP.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <label className="grid gap-1.5 text-sm text-on-surface">
            <span className="font-medium">File Sampel ER</span>
            <input
              id="sampel-er-file"
              type="file"
              accept=".xlsx,.csv"
              disabled={masterLoading || isParsing || isImporting}
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                setParsed(null);
                setImportFeedback(null);
              }}
              className="min-h-11 w-full rounded-md border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm file:mr-3 file:rounded-sm file:border-0 file:bg-surface-container file:px-3 file:py-1 file:text-xs file:font-medium"
            />
            <span className="text-xs text-on-surface-variant">
              Periode tujuan: <span className="font-mono">{period}</span>
            </span>
          </label>
          <button
            type="button"
            onClick={analyzeFile}
            disabled={!file || !masterData || masterLoading || isParsing}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-outline-variant px-4 text-sm font-medium text-on-surface hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isParsing ? (
              <LoaderCircle className="animate-spin" aria-hidden="true" size={16} />
            ) : (
              <FileSpreadsheet aria-hidden="true" size={16} />
            )}
            {isParsing ? "Membaca file..." : "Analisis File"}
          </button>
        </div>

        {masterError && (
          <p role="alert" className="mt-4 text-sm text-error">
            Profil dan master kontrol gagal dimuat; file belum dapat dianalisis.
          </p>
        )}
        {importFeedback && (
          <p
            role={importFeedback.kind === "error" ? "alert" : "status"}
            className={`mt-4 rounded-md border px-4 py-3 text-sm ${
              importFeedback.kind === "error"
                ? "border-error/30 bg-error-container text-on-error-container"
                : "border-outline-variant bg-surface-container-low text-on-surface"
            }`}
          >
            {importFeedback.message}
          </p>
        )}

        {parsed && (
          <div className="mt-5">
            {parsed.branchRows === 0 ? (
              <p className="rounded-md border border-outline-variant px-4 py-3 text-sm text-on-surface-variant">
                Tidak ada baris untuk cabang auditor. Tidak ada data yang
                dikirim ke Supabase.
              </p>
            ) : (
              <>
                <div className="table-scroll border-y border-outline-variant">
                  <table className="w-full min-w-[34rem] text-left text-sm">
                    <thead className="bg-surface-container-low text-xs text-on-surface-variant">
                      <tr>
                        <th scope="col" className="px-3 py-2.5 font-medium">
                          Kode ER
                        </th>
                        <th scope="col" className="px-3 py-2.5 font-medium">
                          Jenis ER
                        </th>
                        <th scope="col" className="px-3 py-2.5 text-right font-medium">
                          Temuan
                        </th>
                        <th scope="col" className="px-3 py-2.5 text-right font-medium">
                          Transaksi
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {parsed.items.slice(0, 8).map((item) => (
                        <tr key={item.kode_kontrol}>
                          <td className="px-3 py-2.5 font-mono text-xs">
                            {item.kode_kontrol}
                          </td>
                          <td className="px-3 py-2.5">
                            {item.jenis_er_sumber ?? "—"}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-xs">
                            {item.temuan_er}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-xs">
                            {item.transaksi_er}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {parsed.items.length > 8 && (
                  <p className="mt-2 text-xs text-on-surface-variant">
                    Pratinjau 8 dari {parsed.items.length} kode ER.
                  </p>
                )}
                <button
                  type="button"
                  onClick={importFile}
                  disabled={isImporting || !parsed.items.length}
                  className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-60"
                >
                  {isImporting ? (
                    <LoaderCircle
                      className="animate-spin"
                      aria-hidden="true"
                      size={16}
                    />
                  ) : (
                    <Upload aria-hidden="true" size={16} />
                  )}
                  {isImporting ? "Menyimpan..." : "Simpan Referensi ER"}
                </button>
              </>
            )}
          </div>
        )}
      </section>

      <section className="border-y border-outline-variant py-5">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary-container text-on-primary-container">
            <Download aria-hidden="true" size={18} />
          </span>
          <div>
            <h2 className="font-display text-headline-md text-on-surface">
              Unduh KKP Excel
            </h2>
            <p className="mt-1 text-sm leading-6 text-on-surface-variant">
              Workbook `KKP DETAIL` berisi 35 kolom resmi (`A`–`AI`) untuk
              periode <span className="font-mono">{period}</span>.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={downloadWorkbook}
          disabled={isExporting || masterLoading || !masterData}
          className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-60"
        >
          {isExporting ? (
            <LoaderCircle className="animate-spin" aria-hidden="true" size={16} />
          ) : (
            <Download aria-hidden="true" size={16} />
          )}
          {isExporting ? "Menyusun workbook..." : "Download KKP .xlsx"}
        </button>
        {exportFeedback && (
          <p
            role={exportFeedback.kind === "error" ? "alert" : "status"}
            className={`mt-4 rounded-md border px-4 py-3 text-sm ${
              exportFeedback.kind === "error"
                ? "border-error/30 bg-error-container text-on-error-container"
                : "border-outline-variant bg-surface-container-low text-on-surface"
            }`}
          >
            {exportFeedback.message}
          </p>
        )}
      </section>
    </section>
  );
}
