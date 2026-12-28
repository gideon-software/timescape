"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Calendar,
  LayoutGrid,
  Palette,
  Download,
  Printer,
  Link2,
  Check,
  BookmarkCheck,
  RotateCcw,
  Maximize2,
  X,
  RefreshCw,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { TimescapeLogo } from "@/components/TimescapeLogo";
import { CalendarSvg } from "@/components/CalendarSvg";
import { computeCalendarLayout } from "@/lib/calendar/layout";
import {
  DATE_PRESETS,
  getAutoCalendarTitle,
  getPresetDateRange,
} from "@/lib/calendar/presets";
import { CALENDAR_THEMES, blendHexWithWhite, isValidThemeId } from "@/lib/calendar/themes";
import {
  DEFAULT_CALENDAR_CONFIG,
  DEFAULT_WEEKEND_SHADE_STRENGTH,
  MARGIN_OPTIONS,
  PAPER_SIZES,
  SUPPORTED_FONT_FAMILIES,
  WEEKDAY_LABELS,
  WEEKEND_SHADE_MAX,
  WEEKEND_SHADE_MIN,
  WEEKEND_SHADE_STEP,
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
  type WeekdayStyle,
} from "@/lib/calendar/types";
import { buildShareableUrl, parseUrlConfig } from "@/lib/calendar/urlParams";

const STORAGE_DEFAULTS_KEY = "timescape_user_defaults";

function configEquals(a: CalendarConfig, b: CalendarConfig): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function getSystemInitialConfig(): CalendarConfig {
  const { startDate, endDate } = getPresetDateRange("this_year");
  return { ...DEFAULT_CALENDAR_CONFIG, preset: "this_year", startDate, endDate };
}

function sanitizeStoredConfig(raw: unknown, fallback: CalendarConfig): CalendarConfig {
  if (!raw || typeof raw !== "object") return fallback;
  const obj = raw as Partial<CalendarConfig> & {
    alternatingMonthTint?: unknown;
    showWeekNumbers?: unknown;
  };
  const rest = { ...obj };
  delete rest.alternatingMonthTint;
  delete rest.showWeekNumbers;

  const themeId = isValidThemeId(obj.themeId) ? obj.themeId : fallback.themeId;
  const rawStrength = Number(obj.weekendShadeStrength);
  const weekendShadeStrength =
    !Number.isNaN(rawStrength) &&
    rawStrength >= WEEKEND_SHADE_MIN &&
    rawStrength <= WEEKEND_SHADE_MAX
      ? Math.round(rawStrength)
      : DEFAULT_WEEKEND_SHADE_STRENGTH;

  const merged: CalendarConfig = {
    ...fallback,
    ...rest,
    themeId,
    weekendShadeStrength,
    startDate:
      typeof obj.startDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(obj.startDate)
        ? obj.startDate
        : fallback.startDate,
    endDate:
      typeof obj.endDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(obj.endDate)
        ? obj.endDate
        : fallback.endDate,
  };

  // Recompute dates dynamically for named presets so saved defaults never go stale
  if (merged.preset !== "custom") {
    const fresh = getPresetDateRange(merged.preset, undefined, merged.weekStart);
    merged.startDate = fresh.startDate;
    merged.endDate = fresh.endDate;
  }

  return merged;
}

export default function HomePage() {
  const [config, setConfig] = useState<CalendarConfig>(getSystemInitialConfig);
  const [savedDefaults, setSavedDefaults] = useState<CalendarConfig>(
    getSystemInitialConfig
  );
  const [isHydrated, setIsHydrated] = useState(false);

  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [defaultsSaved, setDefaultsSaved] = useState(false);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);

  // Hydrate saved defaults & URL parameters on client mount
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;

      const base = getSystemInitialConfig();
      let loadedDefaults = base;

      try {
        const raw = localStorage.getItem(STORAGE_DEFAULTS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as unknown;
          loadedDefaults = sanitizeStoredConfig(parsed, base);
        }
      } catch {
        loadedDefaults = base;
      }

      const { partial, hasParams } = parseUrlConfig(window.location.search);
      let initial = loadedDefaults;

      if (hasParams) {
        initial = { ...loadedDefaults, ...partial };
        // Named presets always resolve dynamically to today's equivalent dates
        if (partial.preset && partial.preset !== "custom") {
          const range = getPresetDateRange(
            partial.preset,
            undefined,
            initial.weekStart
          );
          initial.startDate = range.startDate;
          initial.endDate = range.endDate;
        }
      }

      setSavedDefaults(loadedDefaults);
      setConfig(initial);
      setIsHydrated(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Close fullscreen modal on Escape
  useEffect(() => {
    if (!fullscreenOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreenOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreenOpen]);

  const layout = useMemo(() => computeCalendarLayout(config), [config]);

  const autoTitlePlaceholder = useMemo(
    () => getAutoCalendarTitle(config.startDate, config.endDate, config.preset),
    [config.startDate, config.endDate, config.preset]
  );

  const isDirty = useMemo(
    () => isHydrated && !configEquals(config, savedDefaults),
    [config, savedDefaults, isHydrated]
  );

  const update = useCallback(
    <K extends keyof CalendarConfig>(key: K, value: CalendarConfig[K]) => {
      setConfig((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const selectPreset = useCallback((preset: Exclude<DatePreset, "custom">) => {
    setConfig((prev) => {
      const { startDate, endDate } = getPresetDateRange(
        preset,
        undefined,
        prev.weekStart
      );
      return { ...prev, preset, startDate, endDate };
    });
  }, []);

  const handleWeekStartChange = useCallback((nextWeekStart: "sunday" | "monday") => {
    setConfig((prev) => {
      if (prev.preset === "summer") {
        const { startDate, endDate } = getPresetDateRange(
          "summer",
          undefined,
          nextWeekStart
        );
        return { ...prev, weekStart: nextWeekStart, startDate, endDate };
      }
      return { ...prev, weekStart: nextWeekStart };
    });
  }, []);

  const recordTelemetry = useCallback(
    (eventType: "pdf" | "print" | "share") => {
      if (!layout.valid) return;
      fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType,
          preset: config.preset,
          spanDays: layout.spanDays,
          paperSize: config.paperSize,
          orientation: layout.resolvedOrientation,
          columns: layout.resolvedColumns,
          themeId: config.themeId,
          fontFamily: config.fontFamily,
          weekStart: config.weekStart,
          weekdayStyle: config.weekdayStyle,
          options: {
            showOverflowDays: config.showOverflowDays,
            showFoldLines: config.showFoldLines,
            highlightWeekends: config.highlightWeekends,
            weekendShading: config.weekendShading,
            weekendShadeStrength: config.weekendShadeStrength,
            showHolidays: config.showHolidays,
            monthDividerStyle: config.monthDividerStyle,
            dayNumberPosition: config.dayNumberPosition,
          },
        }),
      }).catch(() => {
        // Non-blocking telemetry
      });
    },
    [config, layout]
  );

  const handleDownloadPdf = async () => {
    if (!layout.valid || isExporting) return;
    setIsExporting(true);
    setExportError(null);
    try {
      const { downloadCalendarPdf } = await import("@/lib/calendar/pdfExport");
      await downloadCalendarPdf(config);
      recordTelemetry("pdf");
    } catch (err) {
      console.error("PDF export failed:", err);
      setExportError(
        err instanceof Error
          ? err.message
          : "Could not generate PDF. Try printing directly instead."
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    if (!layout.valid) return;
    recordTelemetry("print");
    window.print();
  };

  const handleCopyShareLink = async () => {
    const url = buildShareableUrl(config, window.location.origin, "/");
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      recordTelemetry("share");
      setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      window.prompt("Copy this shareable link:", url);
    }
  };

  const handleSaveDefaults = () => {
    try {
      localStorage.setItem(STORAGE_DEFAULTS_KEY, JSON.stringify(config));
      setSavedDefaults(config);
      setDefaultsSaved(true);
      setTimeout(() => setDefaultsSaved(false), 2000);
    } catch {
      // Ignore storage quota issues
    }
  };

  const handleResetDefaults = () => {
    setConfig(savedDefaults);
  };

  const weekdayLabelsForStart = WEEKDAY_LABELS[config.weekStart];
  const paperShort = PAPER_SIZES[config.paperSize].shortLabel;

  return (
    <>
      {/* Dynamic @page rule matching exact layout dimensions for single-page vector print */}
      <style>{`@media print { @page { size: ${layout.pageWidthPt}pt ${layout.pageHeightPt}pt; margin: 0; } }`}</style>

      {/* Dedicated print-only root */}
      <div className="timescape-print-root" aria-hidden="true">
        <CalendarSvg layout={layout} config={config} />
      </div>

      {/* Main interactive web studio (locked desktop app-shell) */}
      <div className="app-chrome studio-shell">
        {/* Solid top header — nothing scrolls off or bleeds under it */}
        <header className="app-header">
          <div className="app-header-inner">
            <div className="brand">
              <TimescapeLogo size={40} />
              <div>
                <h1>Timescape</h1>
                <p>Single-page printable calendars</p>
              </div>
            </div>

            <div className="header-actions">
              <ThemeToggle />
            </div>
          </div>
          <div className="header-accent-strip" aria-hidden="true" />
        </header>

        <div className="studio-workspace">
          {/* Left independently scrollable controls pane */}
          <div className="controls-pane">
            <aside className="controls-column" aria-label="Calendar settings">
              {/* 1. Date range */}
              <section className="glass-panel control-card">
                <h2 className="section-heading">
                  <Calendar size={17} />
                  Date range
                </h2>

                <div className="field-group">
                  <span className="field-label">Presets</span>
                  <div className="chip-grid" role="group" aria-label="Date presets">
                    {DATE_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className={`chip ${config.preset === p.id ? "active" : ""}`}
                        onClick={() => selectPreset(p.id)}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="field-row">
                  <div className="field-group">
                    <label className="field-label" htmlFor="ts-start">
                      Start date
                    </label>
                    <input
                      id="ts-start"
                      type="date"
                      className="field-input"
                      value={config.startDate}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          preset: "custom",
                          startDate: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="ts-end">
                      End date
                    </label>
                    <input
                      id="ts-end"
                      type="date"
                      className="field-input"
                      value={config.endDate}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          preset: "custom",
                          endDate: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="ts-title">
                    Calendar title
                    {config.customTitle.trim().length > 0 && (
                      <button
                        type="button"
                        className="inline-reset-link"
                        onClick={() => update("customTitle", "")}
                      >
                        Reset to default
                      </button>
                    )}
                  </label>
                  <input
                    id="ts-title"
                    type="text"
                    className="field-input"
                    maxLength={80}
                    placeholder={autoTitlePlaceholder}
                    value={config.customTitle}
                    onChange={(e) => update("customTitle", e.target.value)}
                  />
                </div>
              </section>

              {/* 2. Layout & page */}
              <section className="glass-panel control-card">
                <h2 className="section-heading">
                  <LayoutGrid size={17} />
                  Layout &amp; page
                </h2>

                <div className="field-row">
                  <div className="field-group">
                    <label className="field-label" htmlFor="ts-paper">
                      Paper size
                    </label>
                    <select
                      id="ts-paper"
                      className="field-select"
                      value={config.paperSize}
                      onChange={(e) =>
                        update("paperSize", e.target.value as PaperSize)
                      }
                    >
                      {(Object.keys(PAPER_SIZES) as PaperSize[]).map((key) => (
                        <option key={key} value={key}>
                          {PAPER_SIZES[key].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field-group">
                    <label className="field-label" htmlFor="ts-margin">
                      Page margins
                    </label>
                    <select
                      id="ts-margin"
                      className="field-select"
                      value={config.marginIn}
                      onChange={(e) =>
                        update("marginIn", Number(e.target.value))
                      }
                    >
                      {MARGIN_OPTIONS.map((m) => (
                        <option key={m} value={m}>
                          {m}&quot;
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="field-group">
                  <span className="field-label">
                    Orientation
                    {config.orientation === "auto" && (
                      <span className="field-hint">
                        Auto: {layout.resolvedOrientation}
                      </span>
                    )}
                  </span>
                  <div className="segmented" role="group" aria-label="Orientation">
                    {(["auto", "portrait", "landscape"] as OrientationSetting[]).map(
                      (o) => (
                        <button
                          key={o}
                          type="button"
                          className={config.orientation === o ? "active" : ""}
                          onClick={() => update("orientation", o)}
                        >
                          {o.charAt(0).toUpperCase() + o.slice(1)}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div className="field-group">
                  <span className="field-label">
                    Columns
                    {config.columns === "auto" && (
                      <span className="field-hint">
                        Auto: {layout.resolvedColumns}{" "}
                        {layout.resolvedColumns === 1 ? "column" : "columns"}
                      </span>
                    )}
                  </span>
                  <div className="segmented" role="group" aria-label="Columns">
                    {(["auto", 1, 2, 3, 4] as ColumnsSetting[]).map((c) => (
                      <button
                        key={String(c)}
                        type="button"
                        className={config.columns === c ? "active" : ""}
                        onClick={() => update("columns", c)}
                      >
                        {c === "auto" ? "Auto" : c}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="field-row">
                  <div className="field-group">
                    <span className="field-label">Week starts on</span>
                    <div
                      className="segmented"
                      role="group"
                      aria-label="Week starts on"
                    >
                      <button
                        type="button"
                        className={config.weekStart === "sunday" ? "active" : ""}
                        onClick={() => handleWeekStartChange("sunday")}
                      >
                        Sunday
                      </button>
                      <button
                        type="button"
                        className={config.weekStart === "monday" ? "active" : ""}
                        onClick={() => handleWeekStartChange("monday")}
                      >
                        Monday
                      </button>
                    </div>
                  </div>

                  <div className="field-group">
                    <label className="field-label" htmlFor="ts-title-pos">
                      Title placement
                    </label>
                    <select
                      id="ts-title-pos"
                      className="field-select"
                      value={config.titlePlacement}
                      onChange={(e) =>
                        update("titlePlacement", e.target.value as TitlePlacement)
                      }
                    >
                      <option value="auto">Auto</option>
                      <option value="pre_start">Pre-start cells</option>
                      <option value="top_row">Top row</option>
                      <option value="end">End cells</option>
                      <option value="header">Page header</option>
                      <option value="off">Off</option>
                    </select>
                  </div>
                </div>

                <div className="toggle-list">
                  <label className="toggle-row">
                    <span className="toggle-row-text">
                      <span>Show overflow days</span>
                      <span className="toggle-row-note">
                        Subtle dates before start and after end dates
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      className="switch-input"
                      checked={config.showOverflowDays}
                      onChange={(e) =>
                        update("showOverflowDays", e.target.checked)
                      }
                    />
                  </label>

                  <label className="toggle-row">
                    <span className="toggle-row-text">
                      <span>Fold lines</span>
                      <span className="toggle-row-note">
                        {layout.resolvedColumns >= 2
                          ? "Full-height dashed creases between columns"
                          : "Applies when using 2 or more columns"}
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      className="switch-input"
                      checked={config.showFoldLines}
                      onChange={(e) => update("showFoldLines", e.target.checked)}
                    />
                  </label>
                </div>
              </section>

              {/* 3. Theme & style */}
              <section className="glass-panel control-card">
                <h2 className="section-heading">
                  <Palette size={17} />
                  Theme &amp; style
                </h2>

                <div className="theme-grid" role="group" aria-label="Color theme">
                  {CALENDAR_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`theme-swatch ${
                        config.themeId === t.id ? "active" : ""
                      }`}
                      onClick={() => update("themeId", t.id)}
                    >
                      <span
                        className="swatch-dot"
                        style={{ backgroundColor: t.accent }}
                        aria-hidden="true"
                      />
                      <span>{t.name}</span>
                    </button>
                  ))}
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="ts-font">
                    Font family
                  </label>
                  <select
                    id="ts-font"
                    className="field-select"
                    value={config.fontFamily}
                    onChange={(e) =>
                      update(
                        "fontFamily",
                        e.target.value as SupportedFontFamily
                      )
                    }
                  >
                    {SUPPORTED_FONT_FAMILIES.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field-group">
                  <span className="field-label">Text size</span>
                  <div className="segmented" role="group" aria-label="Text size">
                    {(["compact", "normal", "large"] as FontScale[]).map(
                      (s) => (
                        <button
                          key={s}
                          type="button"
                          className={config.fontScale === s ? "active" : ""}
                          onClick={() => update("fontScale", s)}
                        >
                          {s.charAt(0).toUpperCase() + s.slice(1)}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div className="field-row">
                  <div className="field-group">
                    <span className="field-label">Weekday labels</span>
                    <div
                      className="segmented"
                      role="group"
                      aria-label="Weekday labels"
                    >
                      {(["1", "2", "3"] as WeekdayStyle[]).map((ws) => (
                        <button
                          key={ws}
                          type="button"
                          className={config.weekdayStyle === ws ? "active" : ""}
                          onClick={() => update("weekdayStyle", ws)}
                        >
                          {weekdayLabelsForStart[ws][0]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="field-group">
                    <span className="field-label">Day number position</span>
                    <div
                      className="pos-picker"
                      role="group"
                      aria-label="Day number position"
                    >
                      {(
                        [
                          { id: "top-left", label: "TL" },
                          { id: "center", label: "•" },
                          { id: "top-right", label: "TR" },
                          { id: "bottom-left", label: "BL" },
                          { id: "bottom-right", label: "BR" },
                        ] as ReadonlyArray<{
                          id: DayNumberPosition;
                          label: string;
                        }>
                      ).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          title={p.id.replace("-", " ")}
                          className={`pos-btn ${
                            config.dayNumberPosition === p.id ? "active" : ""
                          }`}
                          style={
                            p.id === "center"
                              ? { gridColumn: 2, gridRow: "1 / span 2" }
                              : p.id === "top-left"
                              ? { gridColumn: 1, gridRow: 1 }
                              : p.id === "top-right"
                              ? { gridColumn: 3, gridRow: 1 }
                              : p.id === "bottom-left"
                              ? { gridColumn: 1, gridRow: 2 }
                              : { gridColumn: 3, gridRow: 2 }
                          }
                          onClick={() => update("dayNumberPosition", p.id)}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="field-group">
                  <span className="field-label">Month dividers</span>
                  <div
                    className="segmented"
                    role="group"
                    aria-label="Month dividers"
                  >
                    {(
                      [
                        { id: "horizontal", label: "Horizontal" },
                        { id: "stepped", label: "Stepped" },
                        { id: "none", label: "None" },
                      ] as ReadonlyArray<{
                        id: MonthDividerStyle;
                        label: string;
                      }>
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className={
                          config.monthDividerStyle === m.id ? "active" : ""
                        }
                        onClick={() => update("monthDividerStyle", m.id)}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="toggle-list">
                  <label className="toggle-row">
                    <span>Highlight weekends in theme color</span>
                    <input
                      type="checkbox"
                      className="switch-input"
                      checked={config.highlightWeekends}
                      onChange={(e) =>
                        update("highlightWeekends", e.target.checked)
                      }
                    />
                  </label>

                  <label className="toggle-row">
                    <span>Weekend shading</span>
                    <input
                      type="checkbox"
                      className="switch-input"
                      checked={config.weekendShading}
                      onChange={(e) =>
                        update("weekendShading", e.target.checked)
                      }
                    />
                  </label>

                  {config.weekendShading && (
                    <div className="sub-control">
                      <div className="field-label">
                        <span>Shading strength</span>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                          <span
                            className="swatch-dot"
                            style={{
                              width: 12,
                              height: 12,
                              backgroundColor: blendHexWithWhite(
                                layout.theme.accent,
                                config.weekendShadeStrength
                              ),
                            }}
                            aria-hidden="true"
                          />
                          <span className="field-hint">{config.weekendShadeStrength}%</span>
                        </span>
                      </div>
                      <input
                        type="range"
                        className="range-slider"
                        aria-label="Weekend shading strength"
                        min={WEEKEND_SHADE_MIN}
                        max={WEEKEND_SHADE_MAX}
                        step={WEEKEND_SHADE_STEP}
                        value={config.weekendShadeStrength}
                        onChange={(e) =>
                          update("weekendShadeStrength", Number(e.target.value))
                        }
                      />
                      <div className="range-labels">
                        <span>Lighter</span>
                        <span>Darker (print)</span>
                      </div>
                    </div>
                  )}

                  <label className="toggle-row">
                    <span>US federal holidays</span>
                    <input
                      type="checkbox"
                      className="switch-input"
                      checked={config.showHolidays}
                      onChange={(e) => update("showHolidays", e.target.checked)}
                    />
                  </label>
                </div>
              </section>

              {/* Personal defaults bar */}
              <div className="glass-panel defaults-bar">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleSaveDefaults}
                  disabled={!isDirty && !defaultsSaved}
                >
                  {defaultsSaved ? (
                    <>
                      <Check size={14} color="var(--accent-emerald)" /> Saved
                    </>
                  ) : (
                    <>
                      <BookmarkCheck size={14} /> Save as my defaults
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleResetDefaults}
                  disabled={!isDirty}
                >
                  <RotateCcw size={14} /> Reset
                </button>
              </div>
            </aside>

            <footer className="app-footer">
              <span>Timescape by Gideon Software Solutions</span>
            </footer>
          </div>

          {/* Right stationary preview pane */}
          <div className="preview-pane">
            <main className="preview-column">
              <div className="glass-panel preview-toolbar">
                <div className="meta-pill">
                  {layout.valid ? (
                    <span>
                      {layout.totalWeeks} weeks &bull; {layout.resolvedColumns}{" "}
                      {layout.resolvedColumns === 1 ? "column" : "columns"} (
                      {layout.rowsPerCol} rows/col) &bull; {paperShort}{" "}
                      {layout.resolvedOrientation}
                    </span>
                  ) : (
                    <span style={{ color: "var(--accent-rose)" }}>
                      Invalid date range
                    </span>
                  )}
                </div>

                <div className="preview-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={!layout.valid || isExporting}
                    onClick={handleDownloadPdf}
                  >
                    {isExporting ? (
                      <>
                        <RefreshCw size={14} className="spin" /> Creating PDF...
                      </>
                    ) : (
                      <>
                        <Download size={14} /> Download PDF
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={!layout.valid}
                    onClick={handlePrint}
                  >
                    <Printer size={14} /> Print
                  </button>

                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleCopyShareLink}
                  >
                    {copiedUrl ? (
                      <>
                        <Check size={14} color="var(--accent-emerald)" /> Copied
                      </>
                    ) : (
                      <>
                        <Link2 size={14} /> Copy share link
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    title="Full-screen preview"
                    aria-label="Full-screen preview"
                    disabled={!layout.valid}
                    onClick={() => setFullscreenOpen(true)}
                  >
                    <Maximize2 size={15} />
                  </button>
                </div>
              </div>

              {exportError && <div className="error-banner">{exportError}</div>}

              <div className="glass-panel paper-stage">
                <div className={`paper-frame ${layout.resolvedOrientation}`}>
                  <CalendarSvg layout={layout} config={config} />
                </div>
                {layout.titleFallbackNote && (
                  <p className="inline-note">{layout.titleFallbackNote}</p>
                )}
              </div>
            </main>
          </div>
        </div>
      </div>

      {/* Fullscreen inspection modal */}
      {fullscreenOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Full-screen calendar preview"
          onClick={() => setFullscreenOpen(false)}
        >
          <button
            type="button"
            className="btn btn-secondary btn-sm modal-close"
            onClick={() => setFullscreenOpen(false)}
          >
            <X size={15} /> Close
          </button>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <CalendarSvg layout={layout} config={config} />
          </div>
        </div>
      )}
    </>
  );
}
