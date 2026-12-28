import {
  pgTable,
  serial,
  varchar,
  integer,
  boolean,
  timestamp,
  json,
  index,
} from "drizzle-orm/pg-core";

export const calendarEvents = pgTable(
  "calendar_events",
  {
    id: serial("id").primaryKey(),
    eventType: varchar("event_type", { length: 30 }).notNull(), // "pdf" | "print" | "share"
    preset: varchar("preset", { length: 30 }).notNull(),
    spanDays: integer("span_days").notNull(),
    paperSize: varchar("paper_size", { length: 20 }).notNull(),
    orientation: varchar("orientation", { length: 20 }).notNull(),
    columns: integer("columns").notNull(),
    themeId: varchar("theme_id", { length: 40 }).notNull(),
    fontFamily: varchar("font_family", { length: 60 }).notNull(),
    weekStart: varchar("week_start", { length: 10 }).notNull(),
    weekdayStyle: varchar("weekday_style", { length: 10 }).notNull(),
    optionsJson: json("options_json"),
    isAdmin: boolean("is_admin").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("calendar_events_created_at_idx").on(table.createdAt),
    index("calendar_events_event_type_idx").on(table.eventType),
    index("calendar_events_theme_id_idx").on(table.themeId),
    index("calendar_events_preset_idx").on(table.preset),
    index("calendar_events_is_admin_idx").on(table.isAdmin),
  ]
);

export type CalendarEvent = typeof calendarEvents.$inferSelect;
export type NewCalendarEvent = typeof calendarEvents.$inferInsert;
