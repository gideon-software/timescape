import type { CalendarTheme } from "./types";

export const CALENDAR_THEMES: readonly CalendarTheme[] = [
  {
    id: "horizon-blue",
    name: "Horizon Blue",
    accent: "#4A86E8",
    gridBorder: "#D9D9D9",
    text: "#111827",
    textMuted: "#94A3B8",
    weekendBg: "#F5F8FE",
  },
  {
    id: "forest",
    name: "Forest",
    accent: "#059669",
    gridBorder: "#D1D5DB",
    text: "#111827",
    textMuted: "#9CA3AF",
    weekendBg: "#F4FBF7",
  },
  {
    id: "sunrise-coral",
    name: "Sunrise Coral",
    accent: "#EA580C",
    gridBorder: "#E2D9D3",
    text: "#1C1917",
    textMuted: "#A8A29E",
    weekendBg: "#FEF8F4",
  },
  {
    id: "crimson",
    name: "Crimson",
    accent: "#BE123C",
    gridBorder: "#E2D8DB",
    text: "#111827",
    textMuted: "#9CA3AF",
    weekendBg: "#FEF6F7",
  },
  {
    id: "indigo",
    name: "Indigo",
    accent: "#4F46E5",
    gridBorder: "#D8D9E6",
    text: "#111827",
    textMuted: "#94A3B8",
    weekendBg: "#F6F7FE",
  },
  {
    id: "amber",
    name: "Amber",
    accent: "#B45309",
    gridBorder: "#E2DCD2",
    text: "#1C1917",
    textMuted: "#A8A29E",
    weekendBg: "#FEFBF3",
  },
  {
    id: "espresso",
    name: "Espresso",
    accent: "#78350F",
    gridBorder: "#DDD6CF",
    text: "#1C1917",
    textMuted: "#A8A29E",
    weekendBg: "#FCF8F4",
  },
  {
    id: "monochrome",
    name: "Monochrome",
    accent: "#1F2937",
    gridBorder: "#D1D5DB",
    text: "#111827",
    textMuted: "#9CA3AF",
    weekendBg: "#F6F7F9",
  },
] as const;

export const DEFAULT_THEME_ID = "horizon-blue";

export function isValidThemeId(id: string | null | undefined): id is string {
  if (!id) return false;
  return CALENDAR_THEMES.some((t) => t.id === id);
}

export function getThemeById(id: string | null | undefined): CalendarTheme {
  if (!id) return CALENDAR_THEMES[0];
  return CALENDAR_THEMES.find((t) => t.id === id) ?? CALENDAR_THEMES[0];
}
