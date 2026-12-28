export type PaperSize = "letter" | "legal" | "a4" | "tabloid";
export type ResolvedOrientation = "portrait" | "landscape";
export type OrientationSetting = "auto" | ResolvedOrientation;
export type ResolvedColumns = 1 | 2 | 3 | 4;
export type ColumnsSetting = "auto" | ResolvedColumns;
export type WeekStart = "sunday" | "monday";
export type WeekdayStyle = "1" | "2" | "3";
export type DayNumberPosition =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right"
  | "center";
export type TitlePlacement =
  | "auto"
  | "pre_start"
  | "top_row"
  | "end"
  | "header"
  | "off";
export type ResolvedTitlePlacement =
  | "pre_start"
  | "top_row"
  | "end"
  | "header"
  | "off";
export type MonthDividerStyle = "horizontal" | "stepped" | "none";
export type FontScale = "compact" | "normal" | "large";
export type DatePreset =
  | "this_year"
  | "next_year"
  | "this_academic"
  | "next_academic"
  | "summer"
  | "next_12_months"
  | "custom";

export const SUPPORTED_FONT_FAMILIES = [
  "Open Sans",
  "Inter",
  "Plus Jakarta Sans",
  "Roboto",
  "Lato",
  "Lora",
  "Merriweather",
  "JetBrains Mono",
] as const;

export type SupportedFontFamily = (typeof SUPPORTED_FONT_FAMILIES)[number];

export const PAPER_SIZES: Record<
  PaperSize,
  { label: string; widthPt: number; heightPt: number; shortLabel: string }
> = {
  letter: { label: "US Letter (8.5 × 11 in)", shortLabel: "Letter", widthPt: 612, heightPt: 792 },
  legal: { label: "US Legal (8.5 × 14 in)", shortLabel: "Legal", widthPt: 612, heightPt: 1008 },
  a4: { label: "A4 (210 × 297 mm)", shortLabel: "A4", widthPt: 595.28, heightPt: 841.89 },
  tabloid: { label: "Tabloid (11 × 17 in)", shortLabel: "Tabloid", widthPt: 792, heightPt: 1224 },
};

export const MARGIN_OPTIONS = [0.25, 0.35, 0.5, 0.75] as const;

export interface CalendarTheme {
  id: string;
  name: string;
  accent: string;
  gridBorder: string;
  text: string;
  textMuted: string;
}

export const WEEKEND_SHADE_MIN = 4;
export const WEEKEND_SHADE_MAX = 24;
export const WEEKEND_SHADE_STEP = 2;
export const DEFAULT_WEEKEND_SHADE_STRENGTH = 10;

export interface CalendarConfig {
  preset: DatePreset;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  customTitle: string;
  paperSize: PaperSize;
  orientation: OrientationSetting;
  columns: ColumnsSetting;
  marginIn: number;
  weekStart: WeekStart;
  titlePlacement: TitlePlacement;
  showOverflowDays: boolean;
  showFoldLines: boolean;
  themeId: string;
  fontFamily: SupportedFontFamily;
  fontScale: FontScale;
  dayNumberPosition: DayNumberPosition;
  weekdayStyle: WeekdayStyle;
  highlightWeekends: boolean;
  weekendShading: boolean;
  weekendShadeStrength: number;
  monthDividerStyle: MonthDividerStyle;
  showHolidays: boolean;
}

export const WEEKDAY_LABELS: Record<
  WeekStart,
  Record<WeekdayStyle, readonly string[]>
> = {
  sunday: {
    "1": ["S", "M", "T", "W", "T", "F", "S"],
    "2": ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"],
    "3": ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  },
  monday: {
    "1": ["M", "T", "W", "T", "F", "S", "S"],
    "2": ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
    "3": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  },
};

export const DEFAULT_CALENDAR_CONFIG: CalendarConfig = {
  preset: "this_year",
  startDate: "2026-01-01",
  endDate: "2026-12-31",
  customTitle: "",
  paperSize: "letter",
  orientation: "auto",
  columns: "auto",
  marginIn: 0.35,
  weekStart: "sunday",
  titlePlacement: "auto",
  showOverflowDays: true,
  showFoldLines: true,
  themeId: "horizon-blue",
  fontFamily: "Open Sans",
  fontScale: "normal",
  dayNumberPosition: "top-left",
  weekdayStyle: "1",
  highlightWeekends: true,
  weekendShading: false,
  weekendShadeStrength: DEFAULT_WEEKEND_SHADE_STRENGTH,
  monthDividerStyle: "horizontal",
  showHolidays: false,
};
