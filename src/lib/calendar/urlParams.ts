import { parseIsoDate } from "./presets";
import { isValidThemeId } from "./themes";
import {
  DEFAULT_CALENDAR_CONFIG,
  MARGIN_OPTIONS,
  SUPPORTED_FONT_FAMILIES,
  WEEKEND_SHADE_MAX,
  WEEKEND_SHADE_MIN,
  type CalendarConfig,
  type ColumnsSetting,
  type DatePreset,
  type DayNumberPosition,
  type FontScale,
  type MonthDividerStyle,
  type OrientationSetting,
  type PaperSize,
  type SupportedFontFamily,
  type TitlePlacement,
  type WeekStart,
  type WeekdayStyle,
} from "./types";

const VALID_PRESETS = new Set<DatePreset>([
  "this_year",
  "next_year",
  "this_academic",
  "next_academic",
  "summer",
  "next_12_months",
  "custom",
]);
const VALID_PAPERS = new Set<PaperSize>(["letter", "legal", "a4", "tabloid"]);
const VALID_ORIENTATIONS = new Set<OrientationSetting>(["auto", "portrait", "landscape"]);
const VALID_WEEK_STARTS = new Set<WeekStart>(["sunday", "monday"]);
const VALID_WEEKDAY_STYLES = new Set<WeekdayStyle>(["1", "2", "3"]);
const VALID_DAY_POSITIONS = new Set<DayNumberPosition>([
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right",
  "center",
]);
const VALID_TITLE_PLACEMENTS = new Set<TitlePlacement>([
  "auto",
  "pre_start",
  "top_row",
  "end",
  "header",
  "off",
]);
const VALID_DIVIDERS = new Set<MonthDividerStyle>(["horizontal", "stepped", "none"]);
const VALID_SCALES = new Set<FontScale>(["compact", "normal", "large"]);
const VALID_FONTS = new Set<string>(SUPPORTED_FONT_FAMILIES);
const VALID_MARGINS = new Set<number>(MARGIN_OPTIONS);

function parseBool(val: string | null): boolean | undefined {
  if (val === null) return undefined;
  const norm = val.trim().toLowerCase();
  if (norm === "1" || norm === "true" || norm === "yes") return true;
  if (norm === "0" || norm === "false" || norm === "no") return false;
  return undefined;
}

export function parseUrlConfig(
  search: string | URLSearchParams
): { partial: Partial<CalendarConfig>; hasParams: boolean } {
  const params = typeof search === "string" ? new URLSearchParams(search) : search;
  const partial: Partial<CalendarConfig> = {};
  let hasParams = false;

  const set = <K extends keyof CalendarConfig>(key: K, value: CalendarConfig[K]) => {
    partial[key] = value;
    hasParams = true;
  };

  const preset = params.get("p");
  if (preset && VALID_PRESETS.has(preset as DatePreset)) {
    set("preset", preset as DatePreset);
  }

  const start = params.get("s");
  if (start && parseIsoDate(start)) set("startDate", start);

  const end = params.get("e");
  if (end && parseIsoDate(end)) set("endDate", end);

  // If explicit start/end dates are supplied without a preset, treat as custom
  if (!partial.preset && (partial.startDate || partial.endDate)) {
    set("preset", "custom");
  }

  const title = params.get("title");
  if (title !== null) {
    set("customTitle", title.slice(0, 80));
  }

  const paper = params.get("paper");
  if (paper && VALID_PAPERS.has(paper as PaperSize)) {
    set("paperSize", paper as PaperSize);
  }

  const orient = params.get("o");
  if (orient && VALID_ORIENTATIONS.has(orient as OrientationSetting)) {
    set("orientation", orient as OrientationSetting);
  }

  const cols = params.get("c");
  if (cols === "auto") {
    set("columns", "auto");
  } else if (cols === "1" || cols === "2" || cols === "3" || cols === "4") {
    set("columns", Number(cols) as ColumnsSetting);
  }

  const margin = params.get("m");
  if (margin !== null) {
    const num = Number(margin);
    if (VALID_MARGINS.has(num)) set("marginIn", num);
  }

  const ws = params.get("ws");
  if (ws && VALID_WEEK_STARTS.has(ws as WeekStart)) {
    set("weekStart", ws as WeekStart);
  }

  const wd = params.get("wd");
  if (wd && VALID_WEEKDAY_STYLES.has(wd as WeekdayStyle)) {
    set("weekdayStyle", wd as WeekdayStyle);
  }

  const tp = params.get("tp");
  if (tp && VALID_TITLE_PLACEMENTS.has(tp as TitlePlacement)) {
    set("titlePlacement", tp as TitlePlacement);
  }

  const ov = parseBool(params.get("ov"));
  if (ov !== undefined) set("showOverflowDays", ov);

  const fl = parseBool(params.get("fl"));
  if (fl !== undefined) set("showFoldLines", fl);

  const theme = params.get("t");
  if (isValidThemeId(theme)) set("themeId", theme);

  const font = params.get("f");
  if (font && VALID_FONTS.has(font)) set("fontFamily", font as SupportedFontFamily);

  const fs = params.get("fs");
  if (fs && VALID_SCALES.has(fs as FontScale)) set("fontScale", fs as FontScale);

  const dp = params.get("dp");
  if (dp && VALID_DAY_POSITIONS.has(dp as DayNumberPosition)) {
    set("dayNumberPosition", dp as DayNumberPosition);
  }

  const hw = parseBool(params.get("hw"));
  if (hw !== undefined) set("highlightWeekends", hw);

  const wbg = parseBool(params.get("wbg"));
  if (wbg !== undefined) set("weekendShading", wbg);

  const wbs = params.get("wbs");
  if (wbs !== null) {
    const num = Math.round(Number(wbs));
    if (!Number.isNaN(num) && num >= WEEKEND_SHADE_MIN && num <= WEEKEND_SHADE_MAX) {
      set("weekendShadeStrength", num);
    }
  }

  const md = params.get("md");
  if (md && VALID_DIVIDERS.has(md as MonthDividerStyle)) {
    set("monthDividerStyle", md as MonthDividerStyle);
  }

  const hol = parseBool(params.get("hol"));
  if (hol !== undefined) set("showHolidays", hol);

  return { partial, hasParams };
}

export function buildShareableUrl(
  config: CalendarConfig,
  origin: string,
  basePath = "/"
): string {
  const params = new URLSearchParams();
  const def = DEFAULT_CALENDAR_CONFIG;

  params.set("p", config.preset);
  // Only include explicit start/end dates for custom ranges so named presets
  // (e.g. ?p=next_year, ?p=summer) stay evergreen when opened in future years.
  if (config.preset === "custom") {
    params.set("s", config.startDate);
    params.set("e", config.endDate);
  }
  if (config.customTitle.trim()) params.set("title", config.customTitle.trim());
  if (config.paperSize !== def.paperSize) params.set("paper", config.paperSize);
  if (config.orientation !== def.orientation) params.set("o", config.orientation);
  if (config.columns !== def.columns) params.set("c", String(config.columns));
  if (config.marginIn !== def.marginIn) params.set("m", String(config.marginIn));
  if (config.weekStart !== def.weekStart) params.set("ws", config.weekStart);
  if (config.weekdayStyle !== def.weekdayStyle) params.set("wd", config.weekdayStyle);
  if (config.titlePlacement !== def.titlePlacement) params.set("tp", config.titlePlacement);
  if (config.showOverflowDays !== def.showOverflowDays) {
    params.set("ov", config.showOverflowDays ? "1" : "0");
  }
  if (config.showFoldLines !== def.showFoldLines) {
    params.set("fl", config.showFoldLines ? "1" : "0");
  }
  if (config.themeId !== def.themeId) params.set("t", config.themeId);
  if (config.fontFamily !== def.fontFamily) params.set("f", config.fontFamily);
  if (config.fontScale !== def.fontScale) params.set("fs", config.fontScale);
  if (config.dayNumberPosition !== def.dayNumberPosition) {
    params.set("dp", config.dayNumberPosition);
  }
  if (config.highlightWeekends !== def.highlightWeekends) {
    params.set("hw", config.highlightWeekends ? "1" : "0");
  }
  if (config.weekendShading !== def.weekendShading) {
    params.set("wbg", config.weekendShading ? "1" : "0");
  }
  if (config.weekendShadeStrength !== def.weekendShadeStrength) {
    params.set("wbs", String(config.weekendShadeStrength));
  }
  if (config.monthDividerStyle !== def.monthDividerStyle) {
    params.set("md", config.monthDividerStyle);
  }
  if (config.showHolidays !== def.showHolidays) {
    params.set("hol", config.showHolidays ? "1" : "0");
  }

  const qs = params.toString();
  return `${origin}${basePath}${qs ? `?${qs}` : ""}`;
}
