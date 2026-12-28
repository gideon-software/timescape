import { getLaborDay, getMemorialDay } from "./holidays";
import type { DatePreset, WeekStart } from "./types";

export const MAX_CALENDAR_SPAN_DAYS = 732; // ~2 years inclusive

export interface UtcDate {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
}

export const MONTH_ABBR = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function formatIsoDate(d: UtcDate): string {
  return `${String(d.year).padStart(4, "0")}-${pad2(d.month)}-${pad2(d.day)}`;
}

export function parseIsoDate(iso: string): UtcDate | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((iso || "").trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || year > 2200 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function toUtcMs(d: UtcDate): number {
  return Date.UTC(d.year, d.month - 1, d.day);
}

export function fromUtcMs(ms: number): UtcDate {
  const dt = new Date(ms);
  return {
    year: dt.getUTCFullYear(),
    month: dt.getUTCMonth() + 1,
    day: dt.getUTCDate(),
  };
}

export function addDays(d: UtcDate, delta: number): UtcDate {
  return fromUtcMs(toUtcMs(d) + delta * 86_400_000);
}

/** 0 = Sunday .. 6 = Saturday */
export function getDayOfWeek(d: UtcDate): number {
  return new Date(toUtcMs(d)).getUTCDay();
}

export function diffDaysInclusive(start: UtcDate, end: UtcDate): number {
  return Math.round((toUtcMs(end) - toUtcMs(start)) / 86_400_000) + 1;
}

export function getTodayUtc(): UtcDate {
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  };
}

export function validateDateRange(
  startIso: string,
  endIso: string
): { valid: true; start: UtcDate; end: UtcDate; spanDays: number } | { valid: false; error: string } {
  const start = parseIsoDate(startIso);
  if (!start) return { valid: false, error: "Enter a valid start date." };
  const end = parseIsoDate(endIso);
  if (!end) return { valid: false, error: "Enter a valid end date." };
  const spanDays = diffDaysInclusive(start, end);
  if (spanDays < 1) {
    return { valid: false, error: "End date must be on or after start date." };
  }
  if (spanDays > MAX_CALENDAR_SPAN_DAYS) {
    return {
      valid: false,
      error: `Date range must be ${MAX_CALENDAR_SPAN_DAYS} days (about 2 years) or shorter to fit cleanly on one page.`,
    };
  }
  return { valid: true, start, end, spanDays };
}

export function getPresetDateRange(
  preset: Exclude<DatePreset, "custom">,
  refDate: UtcDate = getTodayUtc(),
  weekStart: WeekStart = "sunday"
): { startDate: string; endDate: string } {
  const y = refDate.year;
  const m = refDate.month;

  switch (preset) {
    case "this_year":
      return { startDate: `${y}-01-01`, endDate: `${y}-12-31` };
    case "next_year":
      return { startDate: `${y + 1}-01-01`, endDate: `${y + 1}-12-31` };
    case "this_academic": {
      const startYear = m >= 7 ? y : y - 1;
      return {
        startDate: `${startYear}-07-01`,
        endDate: `${startYear + 1}-06-30`,
      };
    }
    case "next_academic": {
      const startYear = m >= 7 ? y + 1 : y;
      return {
        startDate: `${startYear}-07-01`,
        endDate: `${startYear + 1}-06-30`,
      };
    }
    case "summer": {
      // Week of Memorial Day through week of Labor Day
      const thisYearLabor = getLaborDay(y);
      const thisYearSummerEnd =
        weekStart === "sunday"
          ? addDays(thisYearLabor, 5)
          : addDays(thisYearLabor, 6);
      const summerYear =
        toUtcMs(refDate) > toUtcMs(thisYearSummerEnd) ? y + 1 : y;

      const memorial = getMemorialDay(summerYear); // Monday
      const labor = getLaborDay(summerYear); // Monday

      const start =
        weekStart === "sunday" ? addDays(memorial, -1) : memorial;
      const end =
        weekStart === "sunday" ? addDays(labor, 5) : addDays(labor, 6);

      return {
        startDate: formatIsoDate(start),
        endDate: formatIsoDate(end),
      };
    }
    case "next_12_months": {
      const start = { year: y, month: m, day: 1 };
      const endMs = Date.UTC(y, m + 11, 0);
      const end = fromUtcMs(endMs);
      return {
        startDate: formatIsoDate(start),
        endDate: formatIsoDate(end),
      };
    }
  }
}

export function getAutoCalendarTitle(
  startIso: string,
  endIso: string,
  preset?: DatePreset
): string {
  const check = validateDateRange(startIso, endIso);
  if (!check.valid) return "Calendar";
  const { start, end } = check;

  // Full calendar year
  if (
    start.year === end.year &&
    start.month === 1 &&
    start.day === 1 &&
    end.month === 12 &&
    end.day === 31
  ) {
    return `${start.year} Calendar`;
  }

  // Multiple full calendar years
  if (
    start.month === 1 &&
    start.day === 1 &&
    end.month === 12 &&
    end.day === 31 &&
    end.year > start.year
  ) {
    return `${start.year}–${end.year} Calendar`;
  }

  // Academic year (July 1 – June 30)
  if (
    start.month === 7 &&
    start.day === 1 &&
    end.month === 6 &&
    end.day === 30 &&
    end.year === start.year + 1
  ) {
    return `${start.year}–${end.year} Academic Calendar`;
  }

  // Summer schedule (preset or May/June through Aug/Sep same year)
  if (
    preset === "summer" ||
    (start.year === end.year &&
      (start.month === 5 || start.month === 6) &&
      (end.month === 8 || end.month === 9))
  ) {
    return `Summer ${start.year}`;
  }

  // Same year span
  if (start.year === end.year) {
    return `${MONTH_ABBR[start.month - 1]} – ${MONTH_ABBR[end.month - 1]} ${start.year}`;
  }

  // Cross-year custom span
  return `${MONTH_ABBR[start.month - 1]} ${start.year} – ${MONTH_ABBR[end.month - 1]} ${end.year}`;
}

export const DATE_PRESETS: ReadonlyArray<{
  id: Exclude<DatePreset, "custom">;
  label: string;
}> = [
  { id: "this_year", label: "This year" },
  { id: "next_year", label: "Next year" },
  { id: "this_academic", label: "This academic year" },
  { id: "next_academic", label: "Next academic year" },
  { id: "summer", label: "Summer" },
  { id: "next_12_months", label: "Next 12 months" },
];
