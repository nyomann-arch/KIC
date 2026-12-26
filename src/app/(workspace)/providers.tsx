"use client";

import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { createContext, useContext, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type MasterData = {
  controls: Array<Record<string, unknown>>;
  riskNames: Array<Record<string, unknown>>;
  employees: Array<Record<string, unknown>>;
  lookups: Array<Record<string, unknown>>;
};

type MasterDataState = {
  data?: MasterData;
  isLoading: boolean;
  error: Error | null;
};

const MasterDataContext = createContext<MasterDataState | null>(null);

async function loadMasterData(): Promise<MasterData> {
  const supabase = createClient();
  const [controls, riskNames, employees, lookups] = await Promise.all([
    supabase.from("master_controls").select("*").order("kode"),
    supabase
      .from("master_control_risk_names")
      .select("*")
      .order("kode")
      .order("id"),
    supabase.from("master_employees").select("*").order("nik"),
    supabase
      .from("master_lookup_options")
      .select("*")
      .order("kategori")
      .order("urutan"),
  ]);

  if (controls.error) throw new Error("Kamus kontrol gagal dimuat.");
  if (riskNames.error) throw new Error("Kamus risk name gagal dimuat.");
  if (employees.error) throw new Error("Data pegawai lokal gagal dimuat.");
  if (lookups.error) throw new Error("Kamus lookup gagal dimuat.");

  return {
    controls: controls.data,
    riskNames: riskNames.data,
    employees: employees.data,
    lookups: lookups.data,
  };
}

function MasterDataLoader({ children }: { children: React.ReactNode }) {
  const query = useQuery({
    queryKey: ["master-data"],
    queryFn: loadMasterData,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
  });

  return (
    <MasterDataContext.Provider
      value={{
        data: query.data,
        isLoading: query.isPending,
        error: query.error,
      }}
    >
      {children}
    </MasterDataContext.Provider>
  );
}

export function QueryProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: Infinity,
            gcTime: Infinity,
            retry: false,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <MasterDataLoader>{children}</MasterDataLoader>
    </QueryClientProvider>
  );
}

export function useMasterData() {
  const context = useContext(MasterDataContext);
  if (!context) {
    throw new Error("useMasterData harus digunakan di dalam QueryProviders.");
  }
  return context;
}
