"use client";

import { useQuery } from "@tanstack/react-query";
import type { KkpEntry } from "./kic-types";
import { createClient } from "./supabase/client";

export function kkpEntriesQueryKey(period: string) {
  return ["kkp-entries", period] as const;
}

async function loadKkpEntries(period: string): Promise<KkpEntry[]> {
  const supabase = createClient();
  const entries: KkpEntry[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from("kkp_entries")
      .select("*")
      .eq("periode_bulan", `${period}-01`)
      .order("kode_kontrol")
      .order("nik_maker")
      .range(offset, offset + 999);
    if (error) throw new Error("Daftar kertas kerja gagal dimuat.");

    const page = (data ?? []) as KkpEntry[];
    entries.push(...page);
    if (page.length < 1000) return entries;
    offset += page.length;
  }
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
