import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeErCode,
  parseSampelErRows,
} from "../src/lib/parseSampelEr.ts";

test("normalizeErCode pads ER codes to five digits", () => {
  assert.equal(normalizeErCode("ER1"), "ER00001");
  assert.equal(normalizeErCode(" er00001 "), "ER00001");
  assert.equal(normalizeErCode("ER000001"), "ER000001");
  assert.equal(normalizeErCode("ABC"), null);
});

test("parseSampelErRows keeps only branch rows and groups duplicate codes", () => {
  const rows = [
    ["Kode ER", "Kode Cabang", "Jenis ER", "Temuan ER", "Transaksi ER"],
    ["ER0001", "711", "Kas", 1, 10],
    ["ER00001", "711", "ATM", 2, 20],
    ["ER00002", "712", "Lain", 9, 90],
    ["", "", "", "", ""],
  ];

  const result = parseSampelErRows(rows, "711", new Set(["ER00001", "ER00002"]));

  assert.equal(result.totalRowsRaw, 3);
  assert.equal(result.branchRows, 2);
  assert.deepEqual(result.items, [
    {
      raw_kode_er: "ER0001",
      kode_kontrol: "ER00001",
      jenis_er_sumber: "Kas; ATM",
      kode_kantor: "711",
      temuan_er: 3,
      transaksi_er: 30,
    },
  ]);
});

test("parseSampelErRows reports unknown branch control codes", () => {
  const rows = [
    ["Kode ER", "Kode Cabang", "Temuan ER", "Transaksi ER"],
    ["ER99999", "711", 1, 1],
  ];

  assert.throws(
    () => parseSampelErRows(rows, "711", new Set(["ER00001"])),
    /ER99999/,
  );
});
