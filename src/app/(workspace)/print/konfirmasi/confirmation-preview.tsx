"use client";

import { Printer } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useMasterData } from "@/app/(workspace)/providers";
import {
  formatConfirmationDate,
  getConfirmationRows,
  getInspectionDateRange,
  type ConfirmationStatusFilter,
} from "@/lib/konfirmasiPrint";
import type { KkpEntry } from "@/lib/kic-types";
import { createClient } from "@/lib/supabase/client";

const statusFilters: ConfirmationStatusFilter[] = [
  "Semua temuan",
  "Open",
  "Closed",
];

function currentJakartaDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function currentJakartaPeriod() {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}`;
}

async function loadPrintEntries(period: string): Promise<KkpEntry[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("kkp_entries")
    .select("*")
    .eq("periode_bulan", `${period}-01`)
    .order("kode_kontrol")
    .order("nik_maker");
  if (error) throw new Error("Data konfirmasi gagal dimuat.");
  return data;
}

export function ConfirmationPreview() {
  const { data: masterData, error: masterError, isLoading: masterLoading } =
    useMasterData();
  const searchParams = useSearchParams();
  const requestedPeriod = searchParams.get("periode");
  const period =
    requestedPeriod && /^\d{4}-(0[1-9]|1[0-2])$/.test(requestedPeriod)
      ? requestedPeriod
      : currentJakartaPeriod();
  const entriesQuery = useQuery({
    queryKey: ["confirmation-entries", period],
    queryFn: () => loadPrintEntries(period),
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const entries = entriesQuery.data ?? [];
  const [statusFilter, setStatusFilter] =
    useState<ConfirmationStatusFilter>("Semua temuan");
  const [signatureDate, setSignatureDate] = useState(currentJakartaDate);
  const rows = getConfirmationRows(entries, statusFilter);
  const hasFindings = getConfirmationRows(entries, "Semua temuan").length > 0;
  const dateRange = getInspectionDateRange(entries);
  const profile = masterData?.profile;
  const documentTitle = `KIC_Konfirmasi_${profile?.kode_cabang ?? "cabang"}_${period}`;

  function printConfirmation() {
    const previousTitle = document.title;
    const restoreTitle = () => {
      document.title = previousTitle;
      window.removeEventListener("afterprint", restoreTitle);
    };
    document.title = documentTitle;
    window.addEventListener("afterprint", restoreTitle, { once: true });
    window.print();
  }

  return (
    <>
      <section className="print:hidden mt-10 border-y border-outline-variant py-5">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-secondary">
              Pratinjau dokumen resmi
            </p>
            <h2 className="mt-2 font-display text-headline-lg text-on-surface">
              Konfirmasi Hasil Pemeriksaan
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-on-surface-variant">
              Tinjau temuan dan tanggal tanda tangan sebelum mencetak atau
              menyimpan sebagai PDF.
            </p>
          </div>
          <button
            type="button"
            onClick={printConfirmation}
            disabled={
              masterLoading ||
              entriesQuery.isLoading ||
              Boolean(masterError) ||
              Boolean(entriesQuery.error) ||
              !profile
            }
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-60"
          >
            <Printer aria-hidden="true" size={17} />
            Cetak / Simpan PDF
          </button>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="grid max-w-sm gap-1.5 text-sm text-on-surface">
            <span className="font-medium">Filter status temuan</span>
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as ConfirmationStatusFilter)
              }
              className="min-h-11 rounded-md border border-outline-variant bg-surface-container-lowest px-3 text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
            >
              {statusFilters.map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </label>
          <label className="grid max-w-sm gap-1.5 text-sm text-on-surface">
            <span className="font-medium">Tanggal tanda tangan</span>
            <input
              type="date"
              value={signatureDate}
              onChange={(event) => setSignatureDate(event.target.value)}
              className="min-h-11 rounded-md border border-outline-variant bg-surface-container-lowest px-3 font-mono text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
            />
          </label>
        </div>
        {entriesQuery.isLoading && (
          <p role="status" className="mt-4 text-sm text-on-surface-variant">
            Memuat data pemeriksaan periode {period}...
          </p>
        )}
        {(entriesQuery.error || masterError) && (
          <p
            role="alert"
            className="mt-4 rounded-md border border-error/30 bg-error-container px-4 py-3 text-sm text-on-error-container"
          >
            Data konfirmasi atau profil auditor gagal dimuat. Dokumen belum
            dapat dicetak.
          </p>
        )}
      </section>

      <article
        aria-label="Pratinjau konfirmasi hasil pemeriksaan"
        className="confirmation-document mt-8 bg-white p-5 text-[#1a1c1b] shadow-sm ring-1 ring-outline-variant sm:p-8 print:mt-0 print:p-0 print:shadow-none print:ring-0"
      >
        <header className="border-b-2 border-[#1a1c1b] pb-4 text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em]">
            Kertas Kerja Internal Control
          </p>
          <h1 className="mt-2 text-lg font-bold uppercase tracking-wide">
            Konfirmasi Hasil Pemeriksaan
          </h1>
          <p className="mt-1 text-xs">
            Periode {period}
          </p>
        </header>

        <dl className="my-4 grid grid-cols-2 gap-x-8 gap-y-1 text-xs sm:grid-cols-4">
          <div>
            <dt className="inline font-semibold">Cabang: </dt>
            <dd className="inline">
              {profile
                ? `${profile.kode_cabang} · ${profile.nama_cabang}`
                : "—"}
            </dd>
          </div>
          <div>
            <dt className="inline font-semibold">Area: </dt>
            <dd className="inline">{profile?.area ?? "—"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="inline font-semibold">Tanggal Pemeriksaan: </dt>
            <dd className="inline">
              {dateRange
                ? `${formatConfirmationDate(dateRange.start)} – ${formatConfirmationDate(dateRange.end)}`
                : "—"}
            </dd>
          </div>
        </dl>

        <div className="w-full overflow-x-auto">
          <table className="w-full table-fixed border-collapse text-left text-[10px] leading-[1.25]">
            <colgroup>
              <col style={{ width: "18%" }} />
              <col style={{ width: "16.5%" }} />
              <col style={{ width: "9.2%" }} />
              <col style={{ width: "5.4%" }} />
              <col style={{ width: "6.6%" }} />
              <col style={{ width: "16.1%" }} />
              <col style={{ width: "15.7%" }} />
              <col style={{ width: "6.4%" }} />
              <col style={{ width: "6.1%" }} />
            </colgroup>
            <thead>
              <tr className="bg-[#eeeeeb]">
                {[
                  "Kondisi / Pokok Temuan",
                  "Kriteria",
                  "Penyebab (Deskripsi)",
                  "NIK PIC",
                  "Nama PIC",
                  "Tanggapan & Agreed Action",
                  "Improvement Plan",
                  "Batas Waktu",
                  "Status Temuan",
                ].map((heading) => (
                  <th
                    key={heading}
                    scope="col"
                    className="border border-[#70787c] px-1.5 py-2 font-semibold"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length ? (
                rows.map((entry) => (
                  <tr key={entry.id}>
                    <td className="whitespace-pre-wrap border border-[#70787c] px-1.5 py-2 align-top">
                      {entry.pokok_temuan}
                    </td>
                    <td className="whitespace-pre-wrap border border-[#70787c] px-1.5 py-2 align-top">
                      {entry.criteria || "—"}
                    </td>
                    <td className="whitespace-pre-wrap border border-[#70787c] px-1.5 py-2 align-top">
                      {entry.analisa_penyebab || "—"}
                    </td>
                    <td className="break-all border border-[#70787c] px-1.5 py-2 align-top">
                      {entry.nik_maker || "—"}
                    </td>
                    <td className="break-words border border-[#70787c] px-1.5 py-2 align-top">
                      {entry.nama_maker || "—"}
                    </td>
                    <td className="whitespace-pre-wrap border border-[#70787c] px-1.5 py-2 align-top">
                      {entry.tanggapan_agreed_action || "—"}
                    </td>
                    <td className="whitespace-pre-wrap border border-[#70787c] px-1.5 py-2 align-top">
                      {entry.usulan_perbaikan || "—"}
                    </td>
                    <td className="border border-[#70787c] px-1.5 py-2 align-top">
                      {formatConfirmationDate(entry.target_date)}
                    </td>
                    <td className="border border-[#70787c] px-1.5 py-2 align-top font-semibold">
                      {entry.status}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={9}
                    className="border border-[#70787c] px-3 py-6 text-center font-semibold uppercase tracking-[0.15em]"
                  >
                    {hasFindings
                      ? "Tidak ada temuan sesuai filter"
                      : "Nihil"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <section className="signature-block mt-8">
          <p className="mb-5 text-right text-xs">
            Tanggal tanda tangan: {formatConfirmationDate(signatureDate)}
          </p>
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
            {[
              { label: "BIC", name: profile?.nama_bic },
              { label: "RICM", name: profile?.default_ricm },
              { label: "BOSM/OS/OO", name: profile?.default_bosm },
              { label: "BM", name: profile?.default_bm },
            ].map((signer) => (
              <div
                key={signer.label}
                className="flex min-h-24 flex-col justify-between border-b border-[#1a1c1b] px-1 pb-1 text-center text-xs"
              >
                <span className="font-semibold">{signer.label}</span>
                <span>{signer.name || " "}</span>
              </div>
            ))}
          </div>
        </section>
      </article>
    </>
  );
}
