import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeCalendarLayout } from "./layout";
import { getPresetDateRange } from "./presets";
import { CALENDAR_THEMES, blendHexWithWhite, getThemeById, isValidThemeId } from "./themes";
import { DEFAULT_CALENDAR_CONFIG } from "./types";

describe("computeCalendarLayout", () => {
  it("defaults to horizontal month dividers and Horizon Blue theme without aliases", () => {
    assert.equal(DEFAULT_CALENDAR_CONFIG.monthDividerStyle, "horizontal");
    assert.equal(DEFAULT_CALENDAR_CONFIG.themeId, "horizon-blue");
    assert.equal(CALENDAR_THEMES.length, 8);
    assert.equal(isValidThemeId("horizon-blue"), true);
    assert.equal(isValidThemeId("classic-blue"), false);
    assert.equal(getThemeById("nonexistent").id, "horizon-blue");
  });

  it("computes 2026 Monday-first full year with top_row banner balancing 53+1=54=18x3", () => {
    const layout = computeCalendarLayout({
      ...DEFAULT_CALENDAR_CONFIG,
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      weekStart: "monday",
      columns: "auto",
      orientation: "auto",
      titlePlacement: "auto",
    });

    assert.equal(layout.valid, true);
    assert.equal(layout.totalWeeks, 53);
    assert.equal(layout.resolvedColumns, 3);
    assert.equal(layout.resolvedOrientation, "landscape");
    assert.equal(layout.resolvedTitlePlacement, "top_row");
    assert.equal(layout.rowsPerCol, 18);
    assert.equal(layout.title, "2026 Calendar");
    assert.equal(layout.weekdayLabels[0], "M");
  });

  it("places 2021 Monday-first title inline in pre-start cells and draws stepped divider next to title", () => {
    const layout = computeCalendarLayout({
      ...DEFAULT_CALENDAR_CONFIG,
      startDate: "2021-01-01",
      endDate: "2021-12-31",
      weekStart: "monday",
      columns: 3,
      orientation: "landscape",
      titlePlacement: "auto",
      monthDividerStyle: "stepped",
    });

    assert.equal(layout.valid, true);
    assert.equal(layout.preStartEmptyCount, 4);
    assert.equal(layout.resolvedTitlePlacement, "pre_start");
    const jan1 = layout.cells.find((c) => c.isoDate === "2021-01-01");
    assert.ok(jan1);
    const hasLeftStepped = layout.monthDividers.some(
      (l) =>
        Math.abs(l.x1 - jan1.x) < 0.01 &&
        Math.abs(l.x2 - jan1.x) < 0.01 &&
        Math.abs(l.y1 - jan1.y) < 0.01 &&
        Math.abs(l.y2 - (jan1.y + jan1.height)) < 0.01
    );
    assert.equal(hasLeftStepped, true);
  });

  it("defines Summer as Memorial Day week to Labor Day week (1-col portrait)", () => {
    const sunRange = getPresetDateRange(
      "summer",
      { year: 2026, month: 12, day: 28 },
      "sunday"
    );
    assert.equal(sunRange.startDate, "2027-05-30"); // Sun before Memorial Day 2027-05-31
    assert.equal(sunRange.endDate, "2027-09-11"); // Sat after Labor Day 2027-09-06

    const monRange = getPresetDateRange(
      "summer",
      { year: 2026, month: 12, day: 28 },
      "monday"
    );
    assert.equal(monRange.startDate, "2027-05-31"); // Memorial Day Monday
    assert.equal(monRange.endDate, "2027-09-12"); // Sunday end of Labor Day week

    const layout = computeCalendarLayout({
      ...DEFAULT_CALENDAR_CONFIG,
      preset: "summer",
      startDate: sunRange.startDate,
      endDate: sunRange.endDate,
      columns: "auto",
      orientation: "auto",
    });

    assert.equal(layout.valid, true);
    assert.equal(layout.resolvedColumns, 1);
    assert.equal(layout.resolvedOrientation, "portrait");
    assert.equal(layout.title, "Summer 2027");
    assert.equal(layout.foldLines.length, 0);
  });

  it("renders weekday styles S/Su/Sun for Sunday-first and M/Mo/Mon for Monday-first", () => {
    const sun2 = computeCalendarLayout({
      ...DEFAULT_CALENDAR_CONFIG,
      weekStart: "sunday",
      weekdayStyle: "2",
    });
    assert.deepEqual(sun2.weekdayLabels, ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]);

    const mon3 = computeCalendarLayout({
      ...DEFAULT_CALENDAR_CONFIG,
      weekStart: "monday",
      weekdayStyle: "3",
    });
    assert.deepEqual(mon3.weekdayLabels, ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
  });

  it("draws full-height dashed fold lines at exact equal physical thirds/halves with no edge ticks", () => {
    const tri = computeCalendarLayout({
      ...DEFAULT_CALENDAR_CONFIG,
      paperSize: "letter",
      columns: 3,
      orientation: "landscape",
      showFoldLines: true,
    });

    assert.equal(tri.valid, true);
    assert.equal(tri.foldLines.length, 2);
    assert.equal(tri.pageWidthPt, 792);
    assert.ok(Math.abs(tri.foldLines[0].x1 - 264) < 0.01);
    assert.ok(Math.abs(tri.foldLines[1].x1 - 528) < 0.01);
    for (const line of tri.foldLines) {
      assert.equal(line.y1, 0);
      assert.equal(line.y2, tri.pageHeightPt);
    }
    // Gutter symmetry around fold lines
    const col0Right = tri.columns[0].x + tri.columns[0].width;
    const col1Left = tri.columns[1].x;
    assert.ok(Math.abs((tri.foldLines[0].x1 - col0Right) - (col1Left - tri.foldLines[0].x1)) < 0.01);

    const bi = computeCalendarLayout({
      ...DEFAULT_CALENDAR_CONFIG,
      paperSize: "letter",
      columns: 2,
      orientation: "landscape",
      showFoldLines: true,
    });
    assert.equal(bi.foldLines.length, 1);
    assert.ok(Math.abs(bi.foldLines[0].x1 - 396) < 0.01);
  });

  it("blends weekend shading dynamically from accent color and strength", () => {
    const light = blendHexWithWhite("#4A86E8", 6);
    const strong = blendHexWithWhite("#4A86E8", 20);
    assert.notEqual(light, strong);
    assert.ok(strong < light); // darker hex value

    const l1 = computeCalendarLayout({
      ...DEFAULT_CALENDAR_CONFIG,
      weekendShading: true,
      weekendShadeStrength: 6,
    });
    const l2 = computeCalendarLayout({
      ...DEFAULT_CALENDAR_CONFIG,
      weekendShading: true,
      weekendShadeStrength: 20,
    });
    const wk1 = l1.cells.find((c) => c.isWeekend && c.inRange);
    const wk2 = l2.cells.find((c) => c.isWeekend && c.inRange);
    assert.equal(wk1?.bgColor, light);
    assert.equal(wk2?.bgColor, strong);
  });

  it("adds stepped vertical month dividers only in stepped mode", () => {
    const stepped = computeCalendarLayout({
      ...DEFAULT_CALENDAR_CONFIG,
      startDate: "2026-01-01",
      endDate: "2026-03-31",
      monthDividerStyle: "stepped",
    });
    const horizontal = computeCalendarLayout({
      ...DEFAULT_CALENDAR_CONFIG,
      startDate: "2026-01-01",
      endDate: "2026-03-31",
      monthDividerStyle: "horizontal",
    });
    const none = computeCalendarLayout({
      ...DEFAULT_CALENDAR_CONFIG,
      startDate: "2026-01-01",
      endDate: "2026-03-31",
      monthDividerStyle: "none",
    });

    assert.ok(stepped.monthDividers.length > horizontal.monthDividers.length);
    assert.equal(none.monthDividers.length, 0);
  });

  it("promotes 2027-2028 Academic Calendar (Sunday-first) from cramped pre_start to balancing top_row", () => {
    const layout = computeCalendarLayout({
      ...DEFAULT_CALENDAR_CONFIG,
      startDate: "2027-07-01",
      endDate: "2028-06-30",
      weekStart: "sunday",
      columns: "auto",
      orientation: "auto",
      titlePlacement: "auto",
    });

    assert.equal(layout.valid, true);
    assert.equal(layout.preStartEmptyCount, 4);
    assert.equal(layout.totalWeeks, 53);
    assert.equal(layout.resolvedColumns, 3);
    assert.equal(layout.resolvedTitlePlacement, "top_row");
    assert.equal(layout.rowsPerCol, 18);
    assert.ok(layout.columns.every((col) => col.rowCount === 18));
    assert.ok(layout.titleBanner);
    assert.ok(layout.titleBanner.fontSizePt >= 12);
  });

  it("keeps short titles inline in pre_start when they fit comfortably", () => {
    const layout = computeCalendarLayout({
      ...DEFAULT_CALENDAR_CONFIG,
      startDate: "2027-07-01",
      endDate: "2028-06-30",
      weekStart: "sunday",
      customTitle: "2027–2028",
      columns: "auto",
      orientation: "auto",
      titlePlacement: "auto",
    });

    assert.equal(layout.valid, true);
    assert.equal(layout.resolvedTitlePlacement, "pre_start");
  });

  it("promotes very long titles to page header instead of cramming into pre_start or top_row", () => {
    const academicLong = computeCalendarLayout({
      ...DEFAULT_CALENDAR_CONFIG,
      startDate: "2027-07-01",
      endDate: "2028-06-30",
      weekStart: "sunday",
      customTitle: "Smith Family 2027–2028 School Schedule",
      columns: "auto",
      orientation: "auto",
      titlePlacement: "auto",
    });
    assert.equal(academicLong.valid, true);
    assert.equal(academicLong.resolvedTitlePlacement, "header");

    const full2028Long = computeCalendarLayout({
      ...DEFAULT_CALENDAR_CONFIG,
      startDate: "2028-01-01",
      endDate: "2028-12-31",
      weekStart: "sunday",
      customTitle: "Smith Family 2027–2028 School Schedule",
      columns: "auto",
      orientation: "auto",
      titlePlacement: "auto",
    });
    assert.equal(full2028Long.valid, true);
    assert.equal(full2028Long.totalWeeks, 54);
    assert.equal(full2028Long.preStartEmptyCount, 6);
    assert.equal(full2028Long.resolvedTitlePlacement, "header");
  });
});
