import assert from "node:assert/strict";
import test from "node:test";
import {
  filterOpenFollowUps,
  getAgingDays,
  getFindingGroups,
  getJakartaDate,
  getOpenFollowUps,
  getStatusCounts,
} from "../src/lib/dashboardMetrics.ts";

function entry(overrides) {
  return {
    id: "entry",
    periode_bulan: "2026-12-01",
    kode_kontrol: "ER00001",
    tanggal_periksa: "2026-12-01",
    target_date: null,
    nik_maker: null,
    nama_maker: null,
    status: "Nihil",
    jumlah_temuan: 0,
    pokok_temuan: "NIHIL",
    ...overrides,
  };
}

const controls = [
  { kode: "ER00001", unit: "Teller" },
  { kode: "ER00002", unit: "Teller" },
  { kode: "ER00003", unit: "CS" },
];

test("status summary includes each state, including zero-count statuses", () => {
  assert.deepEqual(
    getStatusCounts([
      entry({ status: "Nihil" }),
      entry({ status: "Open" }),
      entry({ status: "Open" }),
      entry({ status: "Closed" }),
    ]),
    [
      { status: "Nihil", jumlah: 1 },
      { status: "N/A", jumlah: 0 },
      { status: "Open", jumlah: 2 },
      { status: "Closed", jumlah: 1 },
    ],
  );
});

test("finding groups sum findings, use Maker or control Unit, and sort highest first", () => {
  const entries = [
    entry({
      kode_kontrol: "ER00001",
      nik_maker: "100",
      nama_maker: "Ayu",
      jumlah_temuan: 2,
    }),
    entry({
      kode_kontrol: "ER00002",
      nik_maker: "100",
      nama_maker: "Ayu",
      jumlah_temuan: 3,
    }),
    entry({
      kode_kontrol: "ER00003",
      nik_maker: "200",
      nama_maker: "Bima",
      jumlah_temuan: 1,
    }),
    entry({ jumlah_temuan: 0 }),
  ];

  assert.deepEqual(getFindingGroups(entries, controls, "Maker"), [
    { nama: "Ayu · 100", jumlah: 5 },
    { nama: "Bima · 200", jumlah: 1 },
  ]);
  assert.deepEqual(getFindingGroups(entries, controls, "Unit"), [
    { nama: "Teller", jumlah: 5 },
    { nama: "CS", jumlah: 1 },
  ]);
});

test("open follow-ups are ordered by inspection age and support aging and overdue filters", () => {
  const entries = [
    entry({
      id: "old",
      status: "Open",
      tanggal_periksa: "2026-10-01",
      target_date: "2026-11-01",
    }),
    entry({
      id: "new",
      status: "Open",
      tanggal_periksa: "2026-12-01",
      target_date: "2027-01-01",
    }),
    entry({ id: "closed", status: "Closed", tanggal_periksa: "2026-09-01" }),
  ];
  const followUps = getOpenFollowUps(entries, "2026-12-26");

  assert.deepEqual(followUps.map(({ id }) => id), ["old", "new"]);
  assert.equal(followUps[0].agingHari, 86);
  assert.deepEqual(
    filterOpenFollowUps(followUps, ">60 hari", "2026-12-26").map(({ id }) => id),
    ["old"],
  );
  assert.deepEqual(
    filterOpenFollowUps(followUps, "Lewat target", "2026-12-26").map(({ id }) => id),
    ["old"],
  );
  assert.equal(getAgingDays("2026-12-27", "2026-12-26"), 0);
});

test("Jakarta date helper returns a date-only value", () => {
  assert.equal(getJakartaDate(new Date("2026-12-26T17:30:00.000Z")), "2026-12-27");
});
