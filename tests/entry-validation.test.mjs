import assert from "node:assert/strict";
import test from "node:test";
import { entrySchema } from "../src/lib/entry-validation.ts";

function entry(overrides = {}) {
  return {
    kode_kontrol: "ER00001",
    tanggal_periksa: "2026-12-01",
    nik_maker: null,
    nama_maker: null,
    bosm_os_oo: null,
    bm: null,
    realisasi_sample: 0,
    jumlah_temuan: 0,
    status: "Nihil",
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
    ...overrides,
  };
}

test("entry schema accepts a valid Nihil row", () => {
  assert.equal(entrySchema.safeParse(entry()).success, true);
});

test("entry schema rejects closed before inspection and missing closed date", () => {
  const earlyClosed = entry({
    status: "Closed",
    pokok_temuan: "Temuan valid",
    jumlah_temuan: 1,
    tanggal_closed: "2026-11-30",
  });
  const missingClosedDate = entry({
    status: "Closed",
    pokok_temuan: "Temuan valid",
    jumlah_temuan: 1,
    tanggal_closed: null,
  });

  assert.equal(entrySchema.safeParse(earlyClosed).success, false);
  assert.equal(entrySchema.safeParse(missingClosedDate).success, false);
});

test("entry schema enforces N/A, Nihil, and Open/Closed business rules", () => {
  assert.equal(
    entrySchema.safeParse(entry({ status: "N/A", realisasi_sample: 1 })).success,
    false,
  );
  assert.equal(
    entrySchema.safeParse(entry({ status: "Nihil", jumlah_temuan: 1 })).success,
    false,
  );
  assert.equal(
    entrySchema.safeParse(
      entry({ status: "Open", pokok_temuan: "pendek" }),
    ).success,
    false,
  );
});

test("entry schema accepts only http and https evidence links", () => {
  assert.equal(
    entrySchema.safeParse(entry({ link_bukti: "https://example.com/bukti" })).success,
    true,
  );
  assert.equal(
    entrySchema.safeParse(entry({ link_bukti: "javascript:alert(1)" })).success,
    false,
  );
});
