"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

type ActionFailure = {
  ok: false;
  message: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

type ActionSuccess<T> = {
  ok: true;
  message: string;
  data: T;
};

type ActionResult<T> = ActionFailure | ActionSuccess<T>;

const profileSchema = z.object({
  nik_bic: z.string().trim().min(1, "NIK BIC wajib diisi.").max(30),
  nama_bic: z.string().trim().min(1, "Nama BIC wajib diisi.").max(120),
  kode_cabang: z.string().trim().min(1, "Kode cabang wajib diisi.").max(20),
  nama_cabang: z.string().trim().min(1, "Nama cabang wajib diisi.").max(120),
  area: z.string().trim().min(1, "Area wajib diisi.").max(120),
  default_bosm: z.string().trim().max(120).transform((value) => value || null),
  default_bm: z.string().trim().max(120).transform((value) => value || null),
  default_ricm: z.string().trim().max(120).transform((value) => value || null),
});

const employeeSchema = z.object({
  nik: z.string().trim().min(1, "NIK pegawai wajib diisi.").max(30),
  nama: z.string().trim().min(1, "Nama pegawai wajib diisi.").max(120),
});

type AuthorizedClient =
  | { client: Awaited<ReturnType<typeof createClient>>; userId: string }
  | { error: string };

async function getAuthorizedClient(): Promise<AuthorizedClient> {
  const client = await createClient();
  const {
    data: { user },
    error,
  } = await client.auth.getUser();

  if (error || !user) {
    return { error: "Sesi auditor tidak valid. Silakan masuk kembali." };
  }

  return { client, userId: user.id };
}

export async function saveAuditorProfile(
  input: unknown,
): Promise<ActionResult<z.infer<typeof profileSchema>>> {
  const authorized = await getAuthorizedClient();
  if ("error" in authorized) return { ok: false, message: authorized.error };

  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali data profil yang wajib diisi.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { data, error } = await authorized.client
    .from("auditor_profile")
    .upsert(
      {
        user_id: authorized.userId,
        ...parsed.data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    )
    .select(
      "nik_bic, nama_bic, kode_cabang, nama_cabang, area, default_bosm, default_bm, default_ricm",
    )
    .single();

  if (error) {
    return {
      ok: false,
      message: "Profil gagal disimpan. Periksa koneksi dan policy Supabase.",
    };
  }

  return {
    ok: true,
    message: "Profil cabang berhasil disimpan.",
    data: data,
  };
}

export async function createBranchEmployee(
  input: unknown,
): Promise<ActionResult<{ nik: string; nama: string }>> {
  const authorized = await getAuthorizedClient();
  if ("error" in authorized) return { ok: false, message: authorized.error };

  const parsed = employeeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali NIK dan nama pegawai.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { data, error } = await authorized.client
    .from("master_employees")
    .insert({ ...parsed.data, is_branch_local: true, is_active: true })
    .select("nik, nama")
    .single();

  if (error) {
    return {
      ok: false,
      message:
        error.code === "23505"
          ? "NIK tersebut sudah terdaftar."
          : "Pegawai gagal ditambahkan. Periksa koneksi dan policy Supabase.",
    };
  }

  return { ok: true, message: "Pegawai berhasil ditambahkan.", data };
}

export async function updateBranchEmployee(
  nik: unknown,
  nama: unknown,
): Promise<ActionResult<{ nik: string; nama: string }>> {
  const authorized = await getAuthorizedClient();
  if ("error" in authorized) return { ok: false, message: authorized.error };

  const parsed = employeeSchema.safeParse({ nik, nama });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali nama pegawai.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { data, error } = await authorized.client
    .from("master_employees")
    .update({ nama: parsed.data.nama })
    .eq("nik", parsed.data.nik)
    .eq("is_branch_local", true)
    .select("nik, nama")
    .maybeSingle();

  if (error) {
    return {
      ok: false,
      message: "Pegawai gagal diperbarui. Periksa koneksi dan policy Supabase.",
    };
  }
  if (!data) {
    return { ok: false, message: "Pegawai lokal tidak ditemukan." };
  }

  return { ok: true, message: "Pegawai berhasil diperbarui.", data };
}

export async function deleteBranchEmployee(
  nik: unknown,
): Promise<ActionResult<{ nik: string }>> {
  const authorized = await getAuthorizedClient();
  if ("error" in authorized) return { ok: false, message: authorized.error };

  const parsed = z.string().trim().min(1).max(30).safeParse(nik);
  if (!parsed.success) {
    return { ok: false, message: "NIK pegawai tidak valid." };
  }

  const { data, error } = await authorized.client
    .from("master_employees")
    .delete()
    .eq("nik", parsed.data)
    .eq("is_branch_local", true)
    .select("nik")
    .maybeSingle();

  if (error) {
    return {
      ok: false,
      message: "Pegawai gagal dihapus. Periksa koneksi dan policy Supabase.",
    };
  }
  if (!data) {
    return { ok: false, message: "Pegawai lokal tidak ditemukan." };
  }

  return { ok: true, message: "Pegawai berhasil dihapus.", data };
}
