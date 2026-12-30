import { z } from "zod";

const nullableText = z.string().trim().max(5000).nullable();

export const entrySchema = z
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
