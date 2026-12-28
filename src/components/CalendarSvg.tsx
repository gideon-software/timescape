"use client";

import React from "react";
import { getCellHolidayPlacement } from "@/lib/calendar/cellTextLayout";
import {
  estimateTitleWidthPt,
  type CalendarLayout,
} from "@/lib/calendar/layout";
import type { CalendarConfig } from "@/lib/calendar/types";

interface CalendarSvgProps {
  layout: CalendarLayout;
  config: CalendarConfig;
  className?: string;
}

export function CalendarSvg({ layout, config, className = "" }: CalendarSvgProps) {
  if (!layout.valid) {
    return (
      <div
        style={{
          padding: "2.5rem",
          textAlign: "center",
          color: "#64748b",
          fontSize: "0.9rem",
        }}
      >
        {layout.error || "Enter a valid date range to preview your calendar."}
      </div>
    );
  }

  const fontStack = `'${config.fontFamily}', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`;
  const padX = Math.max(2, layout.cellWidthPt * 0.08);
  const padY = Math.max(2, layout.cellHeightPt * 0.10);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${layout.pageWidthPt} ${layout.pageHeightPt}`}
      className={`timescape-calendar-svg ${className}`}
      style={{
        display: "block",
        width: "100%",
        height: "auto",
        background: "#ffffff",
        fontFamily: fontStack,
      }}
      role="img"
      aria-label={`${layout.title} printable calendar`}
    >
      {/* Crisp white page surface */}
      <rect
        x={0}
        y={0}
        width={layout.pageWidthPt}
        height={layout.pageHeightPt}
        fill="#ffffff"
      />

      {/* 1. Subtle cell fills (weekend shading) */}
      {layout.cells.map((cell) =>
        cell.bgColor ? (
          <rect
            key={`bg-${cell.isoDate}-${cell.colIndex}`}
            x={cell.x}
            y={cell.y}
            width={cell.width}
            height={cell.height}
            fill={cell.bgColor}
          />
        ) : null
      )}

      {/* 2. Weekday headers */}
      {layout.columns.map((col) =>
        layout.weekdayLabels.map((label, d) => {
          const isWeekendCol =
            config.weekStart === "sunday" ? d === 0 || d === 6 : d === 5 || d === 6;
          const color =
            config.highlightWeekends && isWeekendCol
              ? layout.theme.accent
              : layout.theme.text;
          const cx = col.gridX + d * layout.cellWidthPt + layout.cellWidthPt / 2;
          const cy = col.dowHeaderY + col.dowHeaderHeight / 2;

          return (
            <text
              key={`dow-${col.colIndex}-${d}`}
              x={cx}
              y={cy}
              fill={color}
              fontSize={layout.dowFontPt}
              fontWeight={700}
              textAnchor="middle"
              dominantBaseline="central"
            >
              {label}
            </text>
          );
        })
      )}

      {/* 3. Title banner */}
      {layout.titleBanner && (
        <text
          x={layout.titleBanner.x + layout.titleBanner.width / 2}
          y={layout.titleBanner.y + layout.titleBanner.height / 2}
          fill={layout.theme.accent}
          fontSize={layout.titleBanner.fontSizePt}
          fontWeight={700}
          textAnchor="middle"
          dominantBaseline="central"
          textLength={
            estimateTitleWidthPt(
              layout.titleBanner.text,
              config.fontFamily,
              layout.titleBanner.fontSizePt
            ) >
            layout.titleBanner.width - 8
              ? Math.max(20, layout.titleBanner.width - 10)
              : undefined
          }
          lengthAdjust="spacingAndGlyphs"
        >
          {layout.titleBanner.text}
        </text>
      )}

      {/* 4. Day numbers, month labels, and holidays */}
      {layout.cells.map((cell) => {
        if (cell.isSuppressedByTitle) return null;
        if (!cell.inRange && !config.showOverflowDays) return null;

        const isMonthStart = cell.isFirstOfMonth && cell.inRange;
        const labelText = isMonthStart ? cell.monthLabel : String(cell.day);
        const fontSize = isMonthStart
          ? config.dayNumberPosition === "center" && config.showHolidays && cell.holidayLabel
            ? Math.min(layout.monthFontPt, cell.height * 0.34)
            : layout.monthFontPt
          : layout.dayFontPt;
        const fontWeight = isMonthStart ? 700 : 400;
        const hasHoliday = Boolean(config.showHolidays && cell.inRange && cell.holidayLabel);

        const placement = getCellHolidayPlacement(
          isMonthStart,
          config.dayNumberPosition,
          hasHoliday
        );

        let color: string;
        if (!cell.inRange) {
          color = layout.theme.textMuted;
        } else if (isMonthStart || (config.highlightWeekends && cell.isWeekend)) {
          color = layout.theme.accent;
        } else {
          color = layout.theme.text;
        }

        let tx: number;
        let ty: number;
        let textAnchor: "start" | "middle" | "end";
        let dominantBaseline: "hanging" | "central" | "auto";

        if (placement.primaryIsAtTop) {
          tx = cell.x + padX;
          ty = cell.y + padY + 0.5;
          textAnchor = "start";
          dominantBaseline = "hanging";
        } else {
          switch (config.dayNumberPosition) {
            case "top-right":
              tx = cell.x + cell.width - padX;
              ty = cell.y + padY + 0.5;
              textAnchor = "end";
              dominantBaseline = "hanging";
              break;
            case "bottom-left":
              tx = cell.x + padX;
              ty = cell.y + cell.height - padY;
              textAnchor = "start";
              dominantBaseline = "auto";
              break;
            case "bottom-right":
              tx = cell.x + cell.width - padX;
              ty = cell.y + cell.height - padY;
              textAnchor = "end";
              dominantBaseline = "auto";
              break;
            case "center":
              tx = cell.x + cell.width / 2;
              ty = cell.y + cell.height * placement.primaryCenterYFactor;
              textAnchor = "middle";
              dominantBaseline = "central";
              break;
            case "top-left":
            default:
              tx = cell.x + padX;
              ty = cell.y + padY + 0.5;
              textAnchor = "start";
              dominantBaseline = "hanging";
              break;
          }
        }

        const holidayColor =
          config.highlightWeekends && cell.isWeekend
            ? layout.theme.accent
            : "#475569";
        const holidayOpacity = 1;

        return (
          <g key={`day-${cell.isoDate}-${cell.colIndex}`}>
            <text
              x={tx}
              y={ty}
              fill={color}
              fontSize={fontSize}
              fontWeight={fontWeight}
              textAnchor={textAnchor}
              dominantBaseline={dominantBaseline}
            >
              {labelText}
            </text>
            {hasHoliday && cell.holidayLabel && (
              <text
                x={
                  placement.holidayCentered
                    ? cell.x + cell.width / 2
                    : cell.x + padX * 0.85
                }
                y={
                  placement.holidayOnTop
                    ? cell.y + padY + 0.4
                    : cell.y + cell.height - padY * 0.8
                }
                fill={holidayColor}
                opacity={holidayOpacity}
                fontSize={layout.holidayFontPt}
                fontWeight={400}
                textAnchor={placement.holidayCentered ? "middle" : "start"}
                dominantBaseline={placement.holidayOnTop ? "hanging" : "auto"}
                textLength={
                  cell.holidayLabel.length * layout.holidayFontPt * 0.52 >
                  cell.width - padX * 1.7
                    ? Math.max(10, cell.width - padX * 1.7)
                    : undefined
                }
                lengthAdjust="spacingAndGlyphs"
              >
                {cell.holidayLabel}
              </text>
            )}
          </g>
        );
      })}

      {/* 5. Thin grid lines */}
      <g shapeRendering="crispEdges">
        {layout.gridLines.map((line, i) => (
          <line
            key={`gl-${i}`}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
            stroke={layout.theme.gridBorder}
            strokeWidth={0.5}
          />
        ))}
      </g>

      {/* 6. Thick month divider lines */}
      <g shapeRendering="crispEdges">
        {layout.monthDividers.map((line, i) => (
          <line
            key={`md-${i}`}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
            stroke={layout.theme.accent}
            strokeWidth={1.6}
            strokeLinecap="square"
          />
        ))}
      </g>

      {/* 7. Printable full-height dashed fold lines (no edge ticks) */}
      {layout.foldLines.map((line, i) => (
        <line
          key={`fl-${i}`}
          x1={line.x1}
          y1={line.y1}
          x2={line.x2}
          y2={line.y2}
          stroke="#64748B"
          strokeWidth={0.75}
          strokeDasharray="4 4"
          opacity={0.8}
        />
      ))}
    </svg>
  );
}
