"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const importSchema = z.object({
  period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  fileName: z.string().trim().min(1).max(255),
  totalRowsRaw: z.number().int().min(0).max(200_000),
  branchRows: z.number().int().min(1).max(200_000),
  items: z
    .array(
      z.object({
        raw_kode_er: z.string().trim().min(1).max(100),
        kode_kontrol: z.string().regex(/^ER\d{5,}$/),
        jenis_er_sumber: z.string().trim().max(500).nullable(),
        kode_kantor: z.string().trim().min(1).max(20),
        temuan_er: z.number().int().min(0),
        transaksi_er: z.number().int().min(0),
      }),
    )
    .min(1)
    .max(500),
});

export async function saveErSampleImport(input: unknown) {
  const parsed = importSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, message: "Data impor Sampel ER tidak valid." };
  }

  const client = await createClient();
  const {
    data: { user },
    error: authError,
  } = await client.auth.getUser();
  if (authError || !user) {
    return {
      ok: false as const,
      message: "Sesi auditor tidak valid. Silakan masuk kembali.",
    };
  }

  const { data: profile, error: profileError } = await client
    .from("auditor_profile")
    .select("kode_cabang")
    .eq("user_id", user.id)
    .single();
  if (profileError || !profile) {
    return { ok: false as const, message: "Profil cabang auditor gagal dimuat." };
  }

  if (
    parsed.data.items.some(
      (item) => item.kode_kantor !== profile.kode_cabang,
    )
  ) {
    return {
      ok: false as const,
      message: "Impor ditolak: file memuat data di luar kode cabang auditor.",
    };
  }

  const periodDate = `${parsed.data.period}-01`;
  const fileName =
    parsed.data.fileName.split(/[\\/]/).pop()?.slice(0, 255) || "sampel-er";
  const { data: importRecord, error: importError } = await client
    .from("er_sample_imports")
    .insert({
      user_id: user.id,
      periode_bulan: periodDate,
      file_name: fileName,
      total_rows_raw: parsed.data.totalRowsRaw,
      branch_rows: parsed.data.branchRows,
    })
    .select("id")
    .single();

  if (importError || !importRecord) {
    return {
      ok: false as const,
      message: "Riwayat impor Sampel ER gagal disimpan.",
    };
  }

  const rows = parsed.data.items.map((item) => ({
    ...item,
    user_id: user.id,
    import_id: importRecord.id,
    periode_bulan: periodDate,
  }));
  const { error: itemsError } = await client
    .from("er_sample_items")
    .upsert(rows, {
      onConflict: "user_id,periode_bulan,kode_kontrol",
    });

  if (itemsError) {
    const { error: cleanupError } = await client
      .from("er_sample_imports")
      .delete()
      .eq("id", importRecord.id)
      .eq("user_id", user.id);
    return {
      ok: false as const,
      message: cleanupError
        ? "Data ER gagal disimpan dan catatan impor sementara gagal dibersihkan."
        : "Data ER gagal disimpan. Catatan impor sementara sudah dibersihkan.",
    };
  }

  const importedCodes = new Set(rows.map((row) => row.kode_kontrol));
  const { data: currentItems, error: currentItemsError } = await client
    .from("er_sample_items")
    .select("id, kode_kontrol")
    .eq("user_id", user.id)
    .eq("periode_bulan", periodDate);
  if (currentItemsError) {
    return {
      ok: false as const,
      message:
        "Impor tersimpan, tetapi data ER lama gagal diperiksa untuk penggantian periode.",
    };
  }

  const staleIds = currentItems
    .filter((item) => !importedCodes.has(item.kode_kontrol))
    .map((item) => item.id);
  if (staleIds.length) {
    const { error: staleItemsError } = await client
      .from("er_sample_items")
      .delete()
      .eq("user_id", user.id)
      .eq("periode_bulan", periodDate)
      .in("id", staleIds);
    if (staleItemsError) {
      return {
        ok: false as const,
        message:
          "Impor tersimpan, tetapi referensi ER yang tidak ada di file baru gagal dibersihkan.",
      };
    }
  }

  return {
    ok: true as const,
    message: `${rows.length} kode ER cabang ${profile.kode_cabang} berhasil disimpan sebagai referensi periode ${parsed.data.period}.`,
    count: rows.length,
  };
}
