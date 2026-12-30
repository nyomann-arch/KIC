import assert from "node:assert/strict";
import test from "node:test";
import {
  sidebarBootScript,
  sidebarStorageKey,
} from "../src/lib/sidebar.ts";

test("sidebar boot script restores the collapsed preference before paint", () => {
  assert.equal(sidebarStorageKey, "kic-sidebar");
  assert.match(sidebarBootScript, /localStorage\.getItem\("kic-sidebar"\)/);
  assert.match(sidebarBootScript, /dataset\.sidebar="collapsed"/);
});
