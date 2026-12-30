import assert from "node:assert/strict";
import test from "node:test";
import {
  jakartaDate,
  jakartaPeriod,
  localDateStamp,
  monthDate,
  previousPeriod,
} from "../src/lib/dates.ts";

test("jakarta date helpers preserve the Asia/Jakarta calendar date", () => {
  const instant = new Date("2026-12-31T17:30:00.000Z");
  assert.equal(jakartaDate(instant), "2027-01-01");
  assert.equal(localDateStamp(instant), "2027-01-01");
  assert.equal(jakartaPeriod(instant), "2027-01");
});

test("month and previous period helpers stay in UTC month arithmetic", () => {
  assert.equal(monthDate("2026-08"), "2026-08-01");
  assert.equal(previousPeriod("2026-01"), "2025-12");
  assert.equal(previousPeriod("2026-12"), "2026-11");
});
