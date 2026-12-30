import assert from "node:assert/strict";
import test from "node:test";
import { fetchAllPages } from "../src/lib/fetch-all.ts";

test("fetchAllPages accumulates pages until a short page", async () => {
  const calls = [];
  const rows = await fetchAllPages((from, to) => {
    calls.push([from, to]);
    if (from === 0) {
      return Promise.resolve({
        data: Array.from({ length: 1000 }, (_, index) => index),
        error: null,
      });
    }
    return Promise.resolve({ data: [1000, 1001], error: null });
  });

  assert.equal(rows.length, 1002);
  assert.deepEqual(calls, [
    [0, 999],
    [1000, 1999],
  ]);
});

test("fetchAllPages throws the page error message", async () => {
  await assert.rejects(
    fetchAllPages(() => Promise.resolve({ data: null, error: { message: "gagal" } })),
    /gagal/,
  );
});
