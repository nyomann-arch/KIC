"use client";

import { useQuery } from "@tanstack/react-query";
import { monthDate } from "@/lib/dates";
import { fetchAllPages } from "@/lib/fetch-all";
import type { KkpEntry, KkpEntryList, KkpEntryMetrics } from "./kic-types";
import { createClient } from "./supabase/client";

export function kkpEntriesQueryKey(period: string) {
  return ["kkp-entries", period] as const;
}

export function kkpEntryDetailQueryKey(id: string) {
  return ["kkp-entry-detail", id] as const;
}

const listColumns =
  "id, periode_bulan, kode_kontrol, tanggal_periksa, nik_maker, nama_maker, realisasi_sample, jumlah_temuan, status, pokok_temuan, criteria, analisa_penyebab, usulan_perbaikan, tanggapan_agreed_action, target_date";

const metricsColumns =
  "kode_kontrol, nik_maker, nama_maker, jumlah_temuan, status";

async function loadKkpEntries(period: string): Promise<KkpEntryList[]> {
  const supabase = createClient();
  return fetchAllPages<KkpEntryList>(
    (from, to) =>
      supabase
        .from("kkp_entries")
        .select(listColumns)
        .eq("periode_bulan", monthDate(period))
        .order("kode_kontrol")
        .order("nik_maker")
        .range(from, to),
    "Daftar kertas kerja gagal dimuat.",
  );
}

async function loadKkpEntryDetail(id: string): Promise<KkpEntry> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("kkp_entries")
    .select("*")
    .eq("id", id)
    .single();
  if (error) throw new Error("Detail baris kertas kerja gagal dimuat.");
  return data;
}

async function loadKkpEntriesMetrics(period: string): Promise<KkpEntryMetrics[]> {
  const supabase = createClient();
  return fetchAllPages<KkpEntryMetrics>(
    (from, to) =>
      supabase
        .from("kkp_entries")
        .select(metricsColumns)
        .eq("periode_bulan", monthDate(period))
        .range(from, to),
    "Metrik kertas kerja gagal dimuat.",
  );
}

export function useKkpEntries(period: string) {
  return useQuery({
    queryKey: kkpEntriesQueryKey(period),
    queryFn: () => loadKkpEntries(period),
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export function useKkpEntriesMetrics(period: string) {
  return useQuery({
    queryKey: ["kkp-entries-metrics", period] as const,
    queryFn: () => loadKkpEntriesMetrics(period),
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export function useKkpEntryDetail(id: string | null) {
  return useQuery({
    queryKey: kkpEntryDetailQueryKey(id ?? ""),
    queryFn: () => loadKkpEntryDetail(id!),
    enabled: id !== null,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** Konversi entri penuh (dari server action) ke subset list. */
export function toEntryList(entry: KkpEntry): KkpEntryList {
  return {
    id: entry.id,
    periode_bulan: entry.periode_bulan,
    kode_kontrol: entry.kode_kontrol,
    tanggal_periksa: entry.tanggal_periksa,
    nik_maker: entry.nik_maker,
    nama_maker: entry.nama_maker,
    realisasi_sample: entry.realisasi_sample,
    jumlah_temuan: entry.jumlah_temuan,
    status: entry.status,
    pokok_temuan: entry.pokok_temuan,
    criteria: entry.criteria,
    analisa_penyebab: entry.analisa_penyebab,
    usulan_perbaikan: entry.usulan_perbaikan,
    tanggapan_agreed_action: entry.tanggapan_agreed_action,
    target_date: entry.target_date,
  };
}
