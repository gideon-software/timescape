import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getCellHolidayPlacement } from "./cellTextLayout";
import type { DayNumberPosition } from "./types";

describe("getCellHolidayPlacement", () => {
  it("never places New Year holiday on top of month-start label (Jan 1)", () => {
    const positions: DayNumberPosition[] = [
      "top-left",
      "top-right",
      "bottom-left",
      "bottom-right",
      "center",
    ];

    for (const pos of positions) {
      const p = getCellHolidayPlacement(true, pos, true);
      if (pos === "center") {
        assert.equal(p.holidayCentered, true);
        assert.equal(p.holidayOnTop, false);
        assert.ok(p.primaryCenterYFactor < 0.42);
      } else {
        assert.equal(p.primaryIsAtTop, true);
        assert.equal(p.holidayOnTop, false);
      }
    }
  });

  it("places holiday on top for regular bottom-aligned day numbers", () => {
    assert.equal(getCellHolidayPlacement(false, "bottom-left", true).holidayOnTop, true);
    assert.equal(getCellHolidayPlacement(false, "bottom-right", true).holidayOnTop, true);
    assert.equal(getCellHolidayPlacement(false, "top-left", true).holidayOnTop, false);
    assert.equal(getCellHolidayPlacement(false, "top-right", true).holidayOnTop, false);
  });
});
