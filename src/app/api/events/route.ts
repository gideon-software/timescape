import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin/auth";
import { isValidThemeId } from "@/lib/calendar/themes";
import { SUPPORTED_FONT_FAMILIES } from "@/lib/calendar/types";
import { db } from "@/lib/db";
import { calendarEvents } from "@/lib/db/schema";

const VALID_EVENT_TYPES = new Set(["pdf", "print", "share"]);
const VALID_PRESETS = new Set([
  "this_year",
  "next_year",
  "this_academic",
  "next_academic",
  "summer",
  "next_12_months",
  "custom",
]);
const VALID_PAPERS = new Set(["letter", "legal", "a4", "tabloid"]);
const VALID_ORIENTATIONS = new Set(["portrait", "landscape"]);
const VALID_WEEK_STARTS = new Set(["sunday", "monday"]);
const VALID_WEEKDAY_STYLES = new Set(["1", "2", "3"]);
const VALID_FONTS = new Set<string>(SUPPORTED_FONT_FAMILIES);

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const eventType = String(body.eventType || "");
  if (!VALID_EVENT_TYPES.has(eventType)) {
    return NextResponse.json({ error: "Invalid event type" }, { status: 400 });
  }

  const preset = VALID_PRESETS.has(String(body.preset))
    ? String(body.preset)
    : "custom";
  const spanDays = Math.max(
    1,
    Math.min(732, Math.round(Number(body.spanDays) || 365))
  );
  const paperSize = VALID_PAPERS.has(String(body.paperSize))
    ? String(body.paperSize)
    : "letter";
  const orientation = VALID_ORIENTATIONS.has(String(body.orientation))
    ? String(body.orientation)
    : "landscape";
  const columns = Math.max(1, Math.min(4, Math.round(Number(body.columns) || 3)));
  const rawTheme = String(body.themeId || "");
  const themeId = isValidThemeId(rawTheme) ? rawTheme : "horizon-blue";
  const fontFamily = VALID_FONTS.has(String(body.fontFamily))
    ? String(body.fontFamily)
    : "Open Sans";
  const weekStart = VALID_WEEK_STARTS.has(String(body.weekStart))
    ? String(body.weekStart)
    : "sunday";
  const weekdayStyle = VALID_WEEKDAY_STYLES.has(String(body.weekdayStyle))
    ? String(body.weekdayStyle)
    : "1";

  const rawOpts =
    body.options && typeof body.options === "object"
      ? (body.options as Record<string, unknown>)
      : {};

  const sanitizedOptions = {
    showOverflowDays: Boolean(rawOpts.showOverflowDays),
    showFoldLines: Boolean(rawOpts.showFoldLines),
    highlightWeekends: Boolean(rawOpts.highlightWeekends),
    weekendShading: Boolean(rawOpts.weekendShading),
    weekendShadeStrength: Math.max(
      4,
      Math.min(24, Math.round(Number(rawOpts.weekendShadeStrength) || 10))
    ),
    showHolidays: Boolean(rawOpts.showHolidays),
    monthDividerStyle:
      rawOpts.monthDividerStyle === "stepped" ||
      rawOpts.monthDividerStyle === "none"
        ? rawOpts.monthDividerStyle
        : "horizontal",
    dayNumberPosition:
      rawOpts.dayNumberPosition === "top-right" ||
      rawOpts.dayNumberPosition === "bottom-left" ||
      rawOpts.dayNumberPosition === "bottom-right" ||
      rawOpts.dayNumberPosition === "center"
        ? rawOpts.dayNumberPosition
        : "top-left",
  };

  if (!db) {
    return NextResponse.json({ ok: true, persisted: false });
  }

  try {
    const isAdmin = await isAdminRequest();
    await db.insert(calendarEvents).values({
      eventType,
      preset,
      spanDays,
      paperSize,
      orientation,
      columns,
      themeId,
      fontFamily,
      weekStart,
      weekdayStyle,
      optionsJson: sanitizedOptions,
      isAdmin,
    });
    return NextResponse.json({ ok: true, persisted: true });
  } catch (err) {
    console.error("Failed to record telemetry event:", err);
    return NextResponse.json({ ok: false, persisted: false }, { status: 200 });
  }
}
