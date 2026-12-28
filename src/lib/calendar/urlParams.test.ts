import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_CALENDAR_CONFIG } from "./types";
import { buildShareableUrl, parseUrlConfig } from "./urlParams";

describe("urlParams", () => {
  it("round-trips non-default calendar settings and maps legacy theme aliases", () => {
    const custom = {
      ...DEFAULT_CALENDAR_CONFIG,
      preset: "custom" as const,
      startDate: "2027-05-15",
      endDate: "2027-08-31",
      customTitle: "Family Summer 2027",
      paperSize: "legal" as const,
      orientation: "portrait" as const,
      columns: 1 as const,
      marginIn: 0.5,
      weekStart: "monday" as const,
      weekdayStyle: "2" as const,
      themeId: "sunrise-coral",
      fontFamily: "Lora" as const,
      fontScale: "large" as const,
      dayNumberPosition: "top-right" as const,
      weekendShading: true,
      weekendShadeStrength: 18,
      monthDividerStyle: "stepped" as const,
      showHolidays: true,
      showFoldLines: false,
    };

    const url = buildShareableUrl(custom, "https://timescape.gideonsoftware.com");
    const parsedUrl = new URL(url);
    const { partial, hasParams } = parseUrlConfig(parsedUrl.search);

    assert.equal(hasParams, true);
    assert.equal(partial.preset, "custom");
    assert.equal(partial.startDate, "2027-05-15");
    assert.equal(partial.endDate, "2027-08-31");
    assert.equal(partial.customTitle, "Family Summer 2027");
    assert.equal(partial.paperSize, "legal");
    assert.equal(partial.orientation, "portrait");
    assert.equal(partial.columns, 1);
    assert.equal(partial.marginIn, 0.5);
    assert.equal(partial.weekStart, "monday");
    assert.equal(partial.weekdayStyle, "2");
    assert.equal(partial.themeId, "sunrise-coral");
    assert.equal(partial.fontFamily, "Lora");
    assert.equal(partial.fontScale, "large");
    assert.equal(partial.dayNumberPosition, "top-right");
    assert.equal(partial.weekendShading, true);
    assert.equal(partial.weekendShadeStrength, 18);
    assert.equal(partial.monthDividerStyle, "stepped");
    assert.equal(partial.showHolidays, true);
    assert.equal(partial.showFoldLines, false);

    // Unknown / removed theme names are ignored cleanly
    const unknownParsed = parseUrlConfig("?t=classic-blue");
    assert.equal(unknownParsed.hasParams, false);
    assert.equal(unknownParsed.partial.themeId, undefined);
  });

  it("omits s and e dates for named presets so shared links stay evergreen", () => {
    const nextYearUrl = buildShareableUrl(
      {
        ...DEFAULT_CALENDAR_CONFIG,
        preset: "next_year",
        startDate: "2027-01-01",
        endDate: "2027-12-31",
      },
      "https://timescape.gideonsoftware.com"
    );
    const nextYearParams = new URL(nextYearUrl).searchParams;
    assert.equal(nextYearParams.get("p"), "next_year");
    assert.equal(nextYearParams.get("s"), null);
    assert.equal(nextYearParams.get("e"), null);

    const summerUrl = buildShareableUrl(
      {
        ...DEFAULT_CALENDAR_CONFIG,
        preset: "summer",
        startDate: "2027-05-30",
        endDate: "2027-09-11",
      },
      "https://timescape.gideonsoftware.com"
    );
    const summerParams = new URL(summerUrl).searchParams;
    assert.equal(summerParams.get("p"), "summer");
    assert.equal(summerParams.get("s"), null);
    assert.equal(summerParams.get("e"), null);

    const customOnlyDates = parseUrlConfig("?s=2027-02-01&e=2027-04-30");
    assert.equal(customOnlyDates.partial.preset, "custom");
  });

  it("ignores invalid query values cleanly", () => {
    const { partial, hasParams } = parseUrlConfig(
      "?paper=poster&t=nonexistent&c=99&ws=friday&wd=9&f=ComicSans"
    );
    assert.equal(hasParams, false);
    assert.deepEqual(partial, {});
  });
});
