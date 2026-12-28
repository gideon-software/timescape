import type { CalendarTheme } from "./types";

export const CALENDAR_THEMES: readonly CalendarTheme[] = [
  {
    id: "horizon-blue",
    name: "Horizon Blue",
    accent: "#4A86E8",
    gridBorder: "#D9D9D9",
    text: "#111827",
    textMuted: "#94A3B8",
  },
  {
    id: "forest",
    name: "Forest",
    accent: "#059669",
    gridBorder: "#D1D5DB",
    text: "#111827",
    textMuted: "#9CA3AF",
  },
  {
    id: "sunrise-coral",
    name: "Sunrise Coral",
    accent: "#EA580C",
    gridBorder: "#E2D9D3",
    text: "#1C1917",
    textMuted: "#A8A29E",
  },
  {
    id: "crimson",
    name: "Crimson",
    accent: "#BE123C",
    gridBorder: "#E2D8DB",
    text: "#111827",
    textMuted: "#9CA3AF",
  },
  {
    id: "indigo",
    name: "Indigo",
    accent: "#4F46E5",
    gridBorder: "#D8D9E6",
    text: "#111827",
    textMuted: "#94A3B8",
  },
  {
    id: "amber",
    name: "Amber",
    accent: "#B45309",
    gridBorder: "#E2DCD2",
    text: "#1C1917",
    textMuted: "#A8A29E",
  },
  {
    id: "espresso",
    name: "Espresso",
    accent: "#78350F",
    gridBorder: "#DDD6CF",
    text: "#1C1917",
    textMuted: "#A8A29E",
  },
  {
    id: "monochrome",
    name: "Monochrome",
    accent: "#1F2937",
    gridBorder: "#D1D5DB",
    text: "#111827",
    textMuted: "#9CA3AF",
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

/**
 * Blends a hex accent color with pure white at the requested tint strength (2%–40%).
 * Returns an uppercase `#RRGGBB` string suitable for both SVG and PDF rendering.
 */
export function blendHexWithWhite(hex: string, strengthPct: number): string {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const clamped = Math.max(2, Math.min(40, strengthPct));
  const t = clamped / 100;

  const mix = (startIdx: number) => {
    const channel = parseInt(full.slice(startIdx, startIdx + 2), 16);
    const blended = Math.round(255 * (1 - t) + channel * t);
    return blended.toString(16).padStart(2, "0").toUpperCase();
  };

  return `#${mix(0)}${mix(2)}${mix(4)}`;
}
