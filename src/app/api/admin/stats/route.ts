import { NextResponse } from "next/server";
import { desc, sql } from "drizzle-orm";
import { isAdminRequest } from "@/lib/admin/auth";
import { db } from "@/lib/db";
import { calendarEvents } from "@/lib/db/schema";

export async function GET(request: Request) {
  const authorized = await isAdminRequest();
  if (!authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const excludeAdmins = searchParams.get("excludeAdmins") !== "false";

  if (!db) {
    return NextResponse.json({
      isLiveDb: false,
      excludeAdmins,
      totals: { total: 0, pdf: 0, print: 0, share: 0 },
      monthlyTrend: [],
      themeBreakdown: [],
      presetBreakdown: [],
      paperBreakdown: [],
      orientationBreakdown: [],
      columnsBreakdown: [],
      weekStartBreakdown: [],
      fontBreakdown: [],
      optionsAdoption: {
        total: 0,
        showHolidays: 0,
        showFoldLines: 0,
        weekendShading: 0,
        showOverflowDays: 0,
      },
      recent: [],
    });
  }

  const filterClause = excludeAdmins
    ? sql`${calendarEvents.isAdmin} = false`
    : sql`TRUE`;

  try {
    const [
      totalsRes,
      monthlyTrend,
      themeBreakdown,
      presetBreakdown,
      paperBreakdown,
      orientationBreakdown,
      columnsBreakdown,
      weekStartBreakdown,
      fontBreakdown,
      optionsRes,
      recent,
    ] = await Promise.all([
      db
        .select({
          total: sql<number>`count(*)::int`,
          pdf: sql<number>`count(*) filter (where ${calendarEvents.eventType} = 'pdf')::int`,
          print: sql<number>`count(*) filter (where ${calendarEvents.eventType} = 'print')::int`,
          share: sql<number>`count(*) filter (where ${calendarEvents.eventType} = 'share')::int`,
        })
        .from(calendarEvents)
        .where(filterClause),

      db
        .select({
          month: sql<string>`to_char(date_trunc('month', ${calendarEvents.createdAt}), 'YYYY-MM')`,
          count: sql<number>`count(*)::int`,
        })
        .from(calendarEvents)
        .where(filterClause)
        .groupBy(sql`date_trunc('month', ${calendarEvents.createdAt})`)
        .orderBy(sql`date_trunc('month', ${calendarEvents.createdAt})`)
        .limit(12),

      db
        .select({
          label: calendarEvents.themeId,
          count: sql<number>`count(*)::int`,
        })
        .from(calendarEvents)
        .where(filterClause)
        .groupBy(calendarEvents.themeId)
        .orderBy(desc(sql`count(*)`))
        .limit(10),

      db
        .select({
          label: calendarEvents.preset,
          count: sql<number>`count(*)::int`,
        })
        .from(calendarEvents)
        .where(filterClause)
        .groupBy(calendarEvents.preset)
        .orderBy(desc(sql`count(*)`)),

      db
        .select({
          label: calendarEvents.paperSize,
          count: sql<number>`count(*)::int`,
        })
        .from(calendarEvents)
        .where(filterClause)
        .groupBy(calendarEvents.paperSize)
        .orderBy(desc(sql`count(*)`)),

      db
        .select({
          label: calendarEvents.orientation,
          count: sql<number>`count(*)::int`,
        })
        .from(calendarEvents)
        .where(filterClause)
        .groupBy(calendarEvents.orientation)
        .orderBy(desc(sql`count(*)`)),

      db
        .select({
          label: sql<string>`${calendarEvents.columns}::text`,
          count: sql<number>`count(*)::int`,
        })
        .from(calendarEvents)
        .where(filterClause)
        .groupBy(calendarEvents.columns)
        .orderBy(calendarEvents.columns),

      db
        .select({
          label: calendarEvents.weekStart,
          count: sql<number>`count(*)::int`,
        })
        .from(calendarEvents)
        .where(filterClause)
        .groupBy(calendarEvents.weekStart)
        .orderBy(desc(sql`count(*)`)),

      db
        .select({
          label: calendarEvents.fontFamily,
          count: sql<number>`count(*)::int`,
        })
        .from(calendarEvents)
        .where(filterClause)
        .groupBy(calendarEvents.fontFamily)
        .orderBy(desc(sql`count(*)`)),

      db
        .select({
          total: sql<number>`count(*)::int`,
          showHolidays: sql<number>`count(*) filter (where (${calendarEvents.optionsJson}->>'showHolidays')::boolean = true)::int`,
          showFoldLines: sql<number>`count(*) filter (where (${calendarEvents.optionsJson}->>'showFoldLines')::boolean = true)::int`,
          weekendShading: sql<number>`count(*) filter (where (${calendarEvents.optionsJson}->>'weekendShading')::boolean = true)::int`,
          showOverflowDays: sql<number>`count(*) filter (where (${calendarEvents.optionsJson}->>'showOverflowDays')::boolean = true)::int`,
        })
        .from(calendarEvents)
        .where(filterClause),

      db
        .select({
          id: calendarEvents.id,
          eventType: calendarEvents.eventType,
          preset: calendarEvents.preset,
          spanDays: calendarEvents.spanDays,
          paperSize: calendarEvents.paperSize,
          orientation: calendarEvents.orientation,
          columns: calendarEvents.columns,
          themeId: calendarEvents.themeId,
          fontFamily: calendarEvents.fontFamily,
          weekStart: calendarEvents.weekStart,
          weekdayStyle: calendarEvents.weekdayStyle,
          isAdmin: calendarEvents.isAdmin,
          createdAt: calendarEvents.createdAt,
        })
        .from(calendarEvents)
        .where(filterClause)
        .orderBy(desc(calendarEvents.createdAt))
        .limit(25),
    ]);

    return NextResponse.json({
      isLiveDb: true,
      excludeAdmins,
      totals: totalsRes[0] ?? { total: 0, pdf: 0, print: 0, share: 0 },
      monthlyTrend,
      themeBreakdown,
      presetBreakdown,
      paperBreakdown,
      orientationBreakdown,
      columnsBreakdown,
      weekStartBreakdown,
      fontBreakdown,
      optionsAdoption: optionsRes[0] ?? {
        total: 0,
        showHolidays: 0,
        showFoldLines: 0,
        weekendShading: 0,
        showOverflowDays: 0,
      },
      recent,
    });
  } catch (err) {
    console.error("Failed to fetch admin stats:", err);
    return NextResponse.json(
      { error: "Failed to load statistics from database." },
      { status: 500 }
    );
  }
}
