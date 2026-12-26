import assert from "node:assert/strict";
import test from "node:test";
import {
  formatConfirmationDate,
  getConfirmationRows,
  getInspectionDateRange,
} from "../src/lib/konfirmasiPrint.ts";

function entry(overrides) {
  return {
    id: "entry",
    user_id: "auditor",
    periode_bulan: "2026-12-01",
    kode_kontrol: "ER00001",
    er_sample_item_id: null,
    tanggal_periksa: "2026-12-10",
    nik_bic: "123",
    nama_bic: "Auditor",
    kode_cabang: "711",
    nama_cabang: "Cabang",
    area: "Area",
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
    created_at: "",
    updated_at: "",
    ...overrides,
  };
}

test("confirmation table excludes non-findings and applies the requested status filter", () => {
  const entries = [
    entry({ id: "nihil", status: "Nihil" }),
    entry({ id: "na", status: "N/A" }),
    entry({ id: "open", status: "Open" }),
    entry({ id: "closed", status: "Closed" }),
  ];

  assert.deepEqual(
    getConfirmationRows(entries, "Semua temuan").map((row) => row.id),
    ["open", "closed"],
  );
  assert.deepEqual(
    getConfirmationRows(entries, "Open").map((row) => row.id),
    ["open"],
  );
  assert.deepEqual(getConfirmationRows(entries, "Closed").map((row) => row.id), [
    "closed",
  ]);
});

test("inspection range uses the earliest and latest valid ISO dates", () => {
  assert.deepEqual(
    getInspectionDateRange([
      entry({ tanggal_periksa: "2026-12-20" }),
      entry({ tanggal_periksa: "2026-12-02" }),
      entry({ tanggal_periksa: "2026-02-30" }),
      entry({ tanggal_periksa: "invalid" }),
    ]),
    { start: "2026-12-02", end: "2026-12-20" },
  );
  assert.equal(getInspectionDateRange([entry({ tanggal_periksa: "invalid" })]), null);
});

test("confirmation dates are formatted in UTC and invalid dates are omitted", () => {
  assert.equal(formatConfirmationDate("2026-12-01"), "01 Des 2026");
  assert.equal(formatConfirmationDate("2026-02-30"), "—");
  assert.equal(formatConfirmationDate(null), "—");
});
