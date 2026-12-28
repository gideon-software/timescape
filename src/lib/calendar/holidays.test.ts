import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getUsHolidaysForRange } from "./holidays";

describe("getUsHolidaysForRange", () => {
  it("computes accurate 2026 US federal holidays", () => {
    const map = getUsHolidaysForRange(2026, 2026);
    assert.equal(map.get("2026-01-01"), "New Year");
    assert.equal(map.get("2026-01-19"), "MLK Day"); // 3rd Mon Jan 2026
    assert.equal(map.get("2026-02-16"), "Presidents"); // 3rd Mon Feb 2026
    assert.equal(map.get("2026-05-25"), "Memorial"); // Last Mon May 2026
    assert.equal(map.get("2026-06-19"), "Juneteenth");
    assert.equal(map.get("2026-07-04"), "July 4th");
    assert.equal(map.get("2026-09-07"), "Labor Day"); // 1st Mon Sep 2026
    assert.equal(map.get("2026-10-12"), "Columbus"); // 2nd Mon Oct 2026
    assert.equal(map.get("2026-11-11"), "Veterans");
    assert.equal(map.get("2026-11-26"), "Thanksgiving"); // 4th Thu Nov 2026
    assert.equal(map.get("2026-12-25"), "Christmas");
  });

  it("omits Juneteenth prior to 2021", () => {
    const map = getUsHolidaysForRange(2020, 2020);
    assert.equal(map.get("2020-06-19"), undefined);
  });
});
