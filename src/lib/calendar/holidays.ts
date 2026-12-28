function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function key(year: number, month1Based: number, day: number): string {
  return `${year}-${pad2(month1Based)}-${pad2(day)}`;
}

/**
 * Returns the day-of-month (1-based) for the nth occurrence of a weekday (0=Sun..6=Sat)
 * in the given year and month (1-based).
 */
export function nthWeekdayOfMonth(
  year: number,
  month1Based: number,
  weekday: number,
  n: number
): number {
  const firstDow = new Date(Date.UTC(year, month1Based - 1, 1)).getUTCDay();
  const offset = (weekday - firstDow + 7) % 7;
  return 1 + offset + (n - 1) * 7;
}

/**
 * Returns the day-of-month (1-based) for the last occurrence of a weekday (0=Sun..6=Sat)
 * in the given year and month (1-based).
 */
export function lastWeekdayOfMonth(
  year: number,
  month1Based: number,
  weekday: number
): number {
  const daysInMonth = new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
  const lastDow = new Date(Date.UTC(year, month1Based - 1, daysInMonth)).getUTCDay();
  const diff = (lastDow - weekday + 7) % 7;
  return daysInMonth - diff;
}

/** Returns Memorial Day (last Monday of May) as { year, month, day }. */
export function getMemorialDay(year: number): { year: number; month: number; day: number } {
  return { year, month: 5, day: lastWeekdayOfMonth(year, 5, 1) };
}

/** Returns Labor Day (first Monday of September) as { year, month, day }. */
export function getLaborDay(year: number): { year: number; month: number; day: number } {
  return { year, month: 9, day: nthWeekdayOfMonth(year, 9, 1, 1) };
}

/**
 * Returns US Federal Holidays for all years in [startYear, endYear] inclusive.
 * Keys are ISO date strings (`YYYY-MM-DD`), values are concise printable labels.
 */
export function getUsHolidaysForRange(
  startYear: number,
  endYear: number
): Map<string, string> {
  const map = new Map<string, string>();
  const lo = Math.min(startYear, endYear);
  const hi = Math.max(startYear, endYear);

  for (let y = lo; y <= hi; y++) {
    const memorial = getMemorialDay(y);
    const labor = getLaborDay(y);

    map.set(key(y, 1, 1), "New Year");
    map.set(key(y, 1, nthWeekdayOfMonth(y, 1, 1, 3)), "MLK Day");
    map.set(key(y, 2, nthWeekdayOfMonth(y, 2, 1, 3)), "Presidents");
    map.set(key(y, memorial.month, memorial.day), "Memorial");
    if (y >= 2021) {
      map.set(key(y, 6, 19), "Juneteenth");
    }
    map.set(key(y, 7, 4), "July 4th");
    map.set(key(y, labor.month, labor.day), "Labor Day");
    map.set(key(y, 10, nthWeekdayOfMonth(y, 10, 1, 2)), "Columbus");
    map.set(key(y, 11, 11), "Veterans");
    map.set(key(y, 11, nthWeekdayOfMonth(y, 11, 4, 4)), "Thanksgiving");
    map.set(key(y, 12, 25), "Christmas");
  }

  return map;
}
