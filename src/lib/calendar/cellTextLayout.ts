import type { DayNumberPosition } from "./types";

export interface CellHolidayPlacement {
  primaryIsAtTop: boolean;
  primaryCenterYFactor: number;
  holidayOnTop: boolean;
  holidayCentered: boolean;
}

/**
 * Pure helper shared by SVG and PDF renderers to guarantee federal holiday labels
 * never collide with month-start labels (e.g. Jan 1 + New Year) or day numbers
 * across all 5 dayNumberPosition modes.
 */
export function getCellHolidayPlacement(
  isMonthStart: boolean,
  dayNumberPosition: DayNumberPosition,
  hasHoliday: boolean
): CellHolidayPlacement {
  // Month-start labels (Jan, Feb, ...) sit at top-left unless centered.
  const primaryIsAtBottom =
    !isMonthStart &&
    (dayNumberPosition === "bottom-left" || dayNumberPosition === "bottom-right");

  const primaryCenterYFactor =
    dayNumberPosition === "center" && hasHoliday
      ? isMonthStart
        ? 0.35
        : 0.38
      : 0.5;

  return {
    primaryIsAtTop: isMonthStart && dayNumberPosition !== "center",
    primaryCenterYFactor,
    holidayOnTop: primaryIsAtBottom,
    holidayCentered: dayNumberPosition === "center",
  };
}
