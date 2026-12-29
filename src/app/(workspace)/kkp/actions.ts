"use server";

import { z } from "zod";
import type { KkpEntry, KkpStatus } from "@/lib/kic-types";
import { createClient } from "@/lib/supabase/server";

type ActionResult<T> =
  | { ok: true; message: string; data: T }
  | { ok: false; message: string; fieldErrors?: Record<string, string[] | undefined> };

const periodSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Periode harus berformat YYYY-MM.");

const nullableText = z.string().trim().max(5000).nullable();
const entrySchema = z
  .object({
    kode_kontrol: z.string().trim().min(1).max(30),
    tanggal_periksa: z.string().date(),
    nik_maker: z.string().trim().max(30).nullable(),
    nama_maker: z.string().trim().max(120).nullable(),
    bosm_os_oo: z.string().trim().max(120).nullable(),
    bm: z.string().trim().max(120).nullable(),
    realisasi_sample: z.number().int().min(0),
    jumlah_temuan: z.number().int().min(0),
    status: z.enum(["Nihil", "N/A", "Open", "Closed"]),
    pokok_temuan: z.string().trim().max(5000),
    nomor_kartu: z.string().trim().max(80).nullable(),
    criteria: nullableText,
    analisa_penyebab_kat: z.string().trim().max(500).nullable(),
    analisa_penyebab: nullableText,
    usulan_perbaikan: nullableText,
    tanggapan_agreed_action: nullableText,
    target_date: z.string().date().nullable(),
    tanggal_closed: z.string().date().nullable(),
    kriteria_temuan: z
      .enum(["Signifikan", "Critical", "Administratif"])
      .nullable(),
    risiko: z.string().trim().max(500).nullable(),
    risk_name: nullableText,
    remarks: nullableText,
    link_bukti: z.preprocess(
      (value) =>
        typeof value === "string" && value.trim() === "" ? null : value,
      z
        .string()
        .trim()
        .max(2000)
        .refine(
          (value) => {
            try {
              const url = new URL(value);
              return url.protocol === "http:" || url.protocol === "https:";
            } catch {
              return false;
            }
          },
          { message: "Link bukti harus berupa URL http/https yang valid." },
        )
        .nullable(),
    ),
  })
  .superRefine((entry, context) => {
    if (
      entry.tanggal_closed &&
      entry.tanggal_closed < entry.tanggal_periksa
    ) {
      context.addIssue({
        code: "custom",
        path: ["tanggal_closed"],
        message: "Tanggal closed tidak boleh sebelum tanggal periksa.",
      });
    }
    if (entry.status === "Closed" && !entry.tanggal_closed) {
      context.addIssue({
        code: "custom",
        path: ["tanggal_closed"],
        message: "Tanggal closed wajib diisi untuk status Closed.",
      });
    }
    if (
      (entry.status === "Open" || entry.status === "Closed") &&
      entry.pokok_temuan.length < 8
    ) {
      context.addIssue({
        code: "custom",
        path: ["pokok_temuan"],
        message: "Pokok temuan minimal 8 karakter untuk status Open/Closed.",
      });
    }
    if (
      entry.status === "N/A" &&
      (entry.realisasi_sample !== 0 || entry.jumlah_temuan !== 0)
    ) {
      context.addIssue({
        code: "custom",
        path: ["status"],
        message: "Status N/A harus memiliki realisasi dan temuan bernilai 0.",
      });
    }
    if (
      entry.status === "Nihil" &&
      (entry.jumlah_temuan !== 0 || entry.pokok_temuan !== "NIHIL")
    ) {
      context.addIssue({
        code: "custom",
        path: ["status"],
        message: "Status Nihil harus memiliki 0 temuan dan pokok temuan NIHIL.",
      });
    }
  });

async function getAuthorizedClient() {
  const client = await createClient();
  const {
    data: { user },
    error,
  } = await client.auth.getUser();

  if (error || !user) {
    return {
      authenticated: false as const,
      error: "Sesi auditor tidak valid. Silakan masuk kembali.",
    };
  }
  return { authenticated: true as const, client, userId: user.id };
}

function monthDate(period: string) {
  return `${period}-01`;
}

function previousPeriod(period: string) {
  const [year, month] = period.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 2, 1));
  return date.toISOString().slice(0, 7);
}

function todayJakarta() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function pairKey(code: string, maker: string | null) {
  return `${code}\u0000${maker ?? ""}`;
}

export async function createMonthlyDraft(
  periodInput: unknown,
): Promise<ActionResult<KkpEntry[]>> {
  const authorized = await getAuthorizedClient();
  if (!authorized.authenticated) return { ok: false, message: authorized.error };

  const parsedPeriod = periodSchema.safeParse(periodInput);
  if (!parsedPeriod.success) {
    return { ok: false, message: "Periode tidak valid." };
  }
  const period = parsedPeriod.data;
  const sourcePeriod = previousPeriod(period);
  const { data: profile, error: profileError } = await authorized.client
    .from("auditor_profile")
    .select(
      "nik_bic, nama_bic, kode_cabang, nama_cabang, area, default_bosm, default_bm",
    )
    .eq("user_id", authorized.userId)
    .single();

  if (profileError || !profile) {
    return { ok: false, message: "Profil auditor gagal dimuat." };
  }

  const [sourceResult, currentResult, controlsResult] = await Promise.all([
    authorized.client
      .from("kkp_entries")
      .select(
        "kode_kontrol, nik_maker, nama_maker, bosm_os_oo, bm, realisasi_sample",
      )
      .eq("user_id", authorized.userId)
      .eq("periode_bulan", monthDate(sourcePeriod))
      .order("kode_kontrol")
      .order("nik_maker"),
    authorized.client
      .from("kkp_entries")
      .select("kode_kontrol, nik_maker")
      .eq("user_id", authorized.userId)
      .eq("periode_bulan", monthDate(period)),
    authorized.client.from("master_controls").select("kode").eq("is_active", true),
  ]);

  if (sourceResult.error || currentResult.error || controlsResult.error) {
    return {
      ok: false,
      message: "Data periode sebelumnya gagal dimuat. Periksa koneksi Supabase.",
    };
  }
  if (!sourceResult.data?.length) {
    return {
      ok: false,
      message: `Belum ada checklist pada periode ${sourcePeriod} untuk dijadikan draf.`,
    };
  }

  const activeCodes = new Set(controlsResult.data.map((control) => control.kode));
  const existing = new Set(
    (currentResult.data ?? []).map((entry) =>
      pairKey(entry.kode_kontrol, entry.nik_maker),
    ),
  );
  const sourcePairs = new Map<
    string,
    (typeof sourceResult.data)[number]
  >();

  for (const entry of sourceResult.data) {
    const key = pairKey(entry.kode_kontrol, entry.nik_maker);
    if (activeCodes.has(entry.kode_kontrol) && !sourcePairs.has(key)) {
      sourcePairs.set(key, entry);
    }
  }

  const draftRows = Array.from(sourcePairs.values())
    .filter((entry) => !existing.has(pairKey(entry.kode_kontrol, entry.nik_maker)))
    .map((entry) => ({
      user_id: authorized.userId,
      periode_bulan: monthDate(period),
      kode_kontrol: entry.kode_kontrol,
      tanggal_periksa: todayJakarta(),
      nik_bic: profile.nik_bic,
      nama_bic: profile.nama_bic,
      kode_cabang: profile.kode_cabang,
      nama_cabang: profile.nama_cabang,
      area: profile.area,
      nik_maker: entry.nik_maker,
      nama_maker: entry.nama_maker,
      bosm_os_oo: profile.default_bosm || entry.bosm_os_oo,
      bm: profile.default_bm || entry.bm,
      realisasi_sample: entry.realisasi_sample ?? 0,
      jumlah_temuan: 0,
      status: "Nihil" as const,
      pokok_temuan: "NIHIL",
    }));

  if (!draftRows.length) {
    return {
      ok: true,
      message: "Semua pasangan kontrol dan Maker dari bulan lalu sudah ada.",
      data: [],
    };
  }

  const { data, error } = await authorized.client
    .from("kkp_entries")
    .insert(draftRows)
    .select("*");

  if (error) {
    return {
      ok: false,
      message: "Draf gagal dibuat. Periksa koneksi dan policy RLS Supabase.",
    };
  }

  return {
    ok: true,
    message: `${data.length} baris draf Nihil berhasil dibuat dari ${sourcePeriod}.`,
    data,
  };
}

export async function markEntriesNihil(
  periodInput: unknown,
  idsInput: unknown,
): Promise<ActionResult<KkpEntry[]>> {
  const authorized = await getAuthorizedClient();
  if (!authorized.authenticated) return { ok: false, message: authorized.error };

  const parsedPeriod = periodSchema.safeParse(periodInput);
  const parsedIds = z.array(z.string().uuid()).min(1).max(500).safeParse(idsInput);
  if (!parsedPeriod.success || !parsedIds.success) {
    return { ok: false, message: "Periode atau daftar baris tidak valid." };
  }

  const { data, error } = await authorized.client
    .from("kkp_entries")
    .update({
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
    })
    .eq("user_id", authorized.userId)
    .eq("periode_bulan", monthDate(parsedPeriod.data))
    .in("id", parsedIds.data)
    .in("status", ["Nihil", "N/A"])
    .select("*");

  if (error) {
    return {
      ok: false,
      message: "Pembaruan Nihil gagal. Periksa koneksi dan policy RLS Supabase.",
    };
  }

  return {
    ok: true,
    message: `${data.length} baris ditandai Nihil.`,
    data,
  };
}

export async function saveKkpEntry(
  periodInput: unknown,
  idInput: unknown,
  input: unknown,
): Promise<ActionResult<KkpEntry>> {
  const authorized = await getAuthorizedClient();
  if (!authorized.authenticated) return { ok: false, message: authorized.error };

  const parsedPeriod = periodSchema.safeParse(periodInput);
  const parsedEntry = entrySchema.safeParse(input);
  const parsedId =
    idInput === null || idInput === undefined
      ? { success: true as const, data: null }
      : z.string().uuid().safeParse(idInput);

  if (!parsedPeriod.success || !parsedEntry.success || !parsedId.success) {
    const validationMessage = parsedEntry.success
      ? undefined
      : Object.values(parsedEntry.error.flatten().fieldErrors)
          .flatMap((messages) => messages ?? [])
          .at(0);
    return {
      ok: false,
      message: validationMessage ?? "Periksa kembali data kertas kerja.",
      fieldErrors: parsedEntry.success
        ? undefined
        : parsedEntry.error.flatten().fieldErrors,
    };
  }

  const { data: profile, error: profileError } = await authorized.client
    .from("auditor_profile")
    .select("nik_bic, nama_bic, kode_cabang, nama_cabang, area")
    .eq("user_id", authorized.userId)
    .single();

  if (profileError || !profile) {
    return { ok: false, message: "Profil auditor gagal dimuat." };
  }

  const { data: control, error: controlError } = await authorized.client
    .from("master_controls")
    .select("kode")
    .eq("kode", parsedEntry.data.kode_kontrol)
    .eq("is_active", true)
    .maybeSingle();
  if (controlError || !control) {
    return { ok: false, message: "Kode kontrol tidak aktif atau tidak ditemukan." };
  }

  if (parsedEntry.data.risk_name) {
    const { data: risk, error: riskError } = await authorized.client
      .from("master_control_risk_names")
      .select("id")
      .eq("kode", parsedEntry.data.kode_kontrol)
      .eq("risk_name", parsedEntry.data.risk_name)
      .maybeSingle();
    if (riskError || !risk) {
      return {
        ok: false,
        message: "Risk name tidak terdaftar untuk kode kontrol tersebut.",
      };
    }
  }

  const values = {
    ...parsedEntry.data,
    user_id: authorized.userId,
    periode_bulan: monthDate(parsedPeriod.data),
    nik_bic: profile.nik_bic,
    nama_bic: profile.nama_bic,
    kode_cabang: profile.kode_cabang,
    nama_cabang: profile.nama_cabang,
    area: profile.area,
    updated_at: new Date().toISOString(),
  };

  const query = parsedId.data
    ? authorized.client
        .from("kkp_entries")
        .update(values)
        .eq("id", parsedId.data)
        .eq("user_id", authorized.userId)
        .eq("periode_bulan", monthDate(parsedPeriod.data))
    : authorized.client.from("kkp_entries").insert(values);
  const { data, error } = await query.select("*").single();

  if (error) {
    return {
      ok: false,
      message: "Baris KKP gagal disimpan. Periksa koneksi dan policy RLS Supabase.",
    };
  }

  return {
    ok: true,
    message: parsedId.data ? "Perubahan temuan berhasil disimpan." : "Baris KKP berhasil dibuat.",
    data,
  };
}

export async function deleteKkpEntry(
  periodInput: unknown,
  idInput: unknown,
): Promise<ActionResult<{ id: string }>> {
  const authorized = await getAuthorizedClient();
  if (!authorized.authenticated) return { ok: false, message: authorized.error };

  const parsedPeriod = periodSchema.safeParse(periodInput);
  const parsedId = z.string().uuid().safeParse(idInput);
  if (!parsedPeriod.success || !parsedId.success) {
    return { ok: false, message: "Periode atau ID baris tidak valid." };
  }

  const { data, error } = await authorized.client
    .from("kkp_entries")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", authorized.userId)
    .eq("periode_bulan", monthDate(parsedPeriod.data))
    .select("id")
    .maybeSingle();

  if (error) {
    return {
      ok: false,
      message: "Baris KKP gagal dihapus. Periksa koneksi dan policy RLS Supabase.",
    };
  }

  if (!data) {
    return {
      ok: false,
      message: "Baris KKP tidak ditemukan atau sudah dihapus.",
    };
  }

  return {
    ok: true,
    message: "Baris KKP berhasil dihapus.",
    data: { id: data.id },
  };
}

export type { KkpStatus };
