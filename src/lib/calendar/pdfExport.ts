"use client";

import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type RGB } from "pdf-lib";
import { getCellHolidayPlacement } from "./cellTextLayout";
import { computeCalendarLayout } from "./layout";
import type { CalendarConfig, SupportedFontFamily } from "./types";

const browserFontCache = new Map<string, ArrayBuffer>();

function hexToRgb(hex: string): RGB {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return rgb(r, g, b);
}

function sanitizeWinAnsi(text: string): string {
  return text.replace(/[\u2013\u2014]/g, "-").replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
}

async function fetchFontBytes(
  family: SupportedFontFamily,
  weight: 400 | 700
): Promise<ArrayBuffer | null> {
  const key = `${family}:${weight}`;
  const cached = browserFontCache.get(key);
  if (cached) return cached;

  try {
    const res = await fetch(
      `/api/font?family=${encodeURIComponent(family)}&weight=${weight}`
    );
    if (!res.ok) return null;
    const bytes = await res.arrayBuffer();
    if (bytes.byteLength < 1000) return null;
    browserFontCache.set(key, bytes);
    return bytes;
  } catch {
    return null;
  }
}

function getFallbackFonts(family: SupportedFontFamily): {
  regular: StandardFonts;
  bold: StandardFonts;
} {
  if (family === "Lora" || family === "Merriweather") {
    return { regular: StandardFonts.TimesRoman, bold: StandardFonts.TimesRomanBold };
  }
  if (family === "JetBrains Mono") {
    return { regular: StandardFonts.Courier, bold: StandardFonts.CourierBold };
  }
  return { regular: StandardFonts.Helvetica, bold: StandardFonts.HelveticaBold };
}

function fitFontSize(
  font: PDFFont,
  text: string,
  initialSize: number,
  maxWidth: number,
  minSize = 5
): number {
  let size = initialSize;
  const measured = font.widthOfTextAtSize(text, size);
  if (measured <= maxWidth || maxWidth <= 0) return size;
  size = (size * maxWidth) / measured;
  return Math.max(minSize, size);
}

export async function generateCalendarPdf(
  config: CalendarConfig
): Promise<Uint8Array> {
  const layout = computeCalendarLayout(config);
  if (!layout.valid) {
    throw new Error(layout.error || "Invalid calendar configuration.");
  }

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`${layout.title} — Timescape`);
  pdfDoc.setCreator("Timescape (timescape.gideonsoftware.com)");
  pdfDoc.setProducer("Timescape Vector PDF Engine");

  const page = pdfDoc.addPage([layout.pageWidthPt, layout.pageHeightPt]);
  const H = layout.pageHeightPt;
  const py = (topY: number) => H - topY;

  let regularFont: PDFFont;
  let boldFont: PDFFont;
  let usingStandardFallback = false;

  const [regBytes, boldBytes] = await Promise.all([
    fetchFontBytes(config.fontFamily, 400),
    fetchFontBytes(config.fontFamily, 700),
  ]);

  if (regBytes && boldBytes) {
    try {
      pdfDoc.registerFontkit(fontkit);
      regularFont = await pdfDoc.embedFont(regBytes, { subset: true });
      boldFont = await pdfDoc.embedFont(boldBytes, { subset: true });
    } catch {
      const fb = getFallbackFonts(config.fontFamily);
      regularFont = await pdfDoc.embedFont(fb.regular);
      boldFont = await pdfDoc.embedFont(fb.bold);
      usingStandardFallback = true;
    }
  } else {
    const fb = getFallbackFonts(config.fontFamily);
    regularFont = await pdfDoc.embedFont(fb.regular);
    boldFont = await pdfDoc.embedFont(fb.bold);
    usingStandardFallback = true;
  }

  const safeText = (s: string) => (usingStandardFallback ? sanitizeWinAnsi(s) : s);

  const accentRgb = hexToRgb(layout.theme.accent);
  const gridRgb = hexToRgb(layout.theme.gridBorder);
  const textRgb = hexToRgb(layout.theme.text);
  const mutedRgb = hexToRgb(layout.theme.textMuted);
  const holidayMutedRgb = hexToRgb("#475569");
  const whiteRgb = rgb(1, 1, 1);

  // Page white background
  page.drawRectangle({
    x: 0,
    y: 0,
    width: layout.pageWidthPt,
    height: layout.pageHeightPt,
    color: whiteRgb,
  });

  // 1. Subtle cell fills (weekend shading)
  for (const cell of layout.cells) {
    if (!cell.bgColor) continue;
    page.drawRectangle({
      x: cell.x,
      y: py(cell.y + cell.height),
      width: cell.width,
      height: cell.height,
      color: hexToRgb(cell.bgColor),
    });
  }

  // 2. Weekday headers
  for (const col of layout.columns) {
    for (let d = 0; d < 7; d++) {
      const label = safeText(layout.weekdayLabels[d]);
      const isWeekendCol =
        config.weekStart === "sunday" ? d === 0 || d === 6 : d === 5 || d === 6;
      const color =
        config.highlightWeekends && isWeekendCol ? accentRgb : textRgb;
      const fontSize = fitFontSize(
        boldFont,
        label,
        layout.dowFontPt,
        layout.cellWidthPt - 4,
        4.5
      );
      const textWidth = boldFont.widthOfTextAtSize(label, fontSize);
      const cellX = col.gridX + d * layout.cellWidthPt;
      const baselineY =
        py(col.dowHeaderY + col.dowHeaderHeight / 2) - fontSize * 0.34;
      page.drawText(label, {
        x: cellX + (layout.cellWidthPt - textWidth) / 2,
        y: baselineY,
        size: fontSize,
        font: boldFont,
        color,
      });
    }
  }

  // 3. Title banner
  if (layout.titleBanner) {
    const tb = layout.titleBanner;
    const text = safeText(tb.text);
    const size = fitFontSize(boldFont, text, tb.fontSizePt, tb.width - 8, 6.5);
    const tw = boldFont.widthOfTextAtSize(text, size);
    page.drawText(text, {
      x: tb.x + (tb.width - tw) / 2,
      y: py(tb.y + tb.height / 2) - size * 0.34,
      size,
      font: boldFont,
      color: accentRgb,
    });
  }

  // 4. Day numbers, month labels, and holiday labels
  const padX = Math.max(2, layout.cellWidthPt * 0.08);
  const padY = Math.max(2, layout.cellHeightPt * 0.10);

  for (const cell of layout.cells) {
    if (cell.isSuppressedByTitle) continue;
    if (!cell.inRange && !config.showOverflowDays) continue;

    const isMonthStart = cell.isFirstOfMonth && cell.inRange;
    const labelText = safeText(isMonthStart ? cell.monthLabel : String(cell.day));
    const useBold = isMonthStart;
    const font = useBold ? boldFont : regularFont;
    const hasHoliday = Boolean(config.showHolidays && cell.inRange && cell.holidayLabel);
    const placement = getCellHolidayPlacement(
      isMonthStart,
      config.dayNumberPosition,
      hasHoliday
    );
    const baseSize = isMonthStart
      ? config.dayNumberPosition === "center" && hasHoliday
        ? Math.min(layout.monthFontPt, cell.height * 0.34)
        : layout.monthFontPt
      : layout.dayFontPt;
    const size = fitFontSize(font, labelText, baseSize, cell.width - padX * 2, 4.5);
    const tw = font.widthOfTextAtSize(labelText, size);

    let color: RGB;
    if (!cell.inRange) {
      color = mutedRgb;
    } else if (isMonthStart || (config.highlightWeekends && cell.isWeekend)) {
      color = accentRgb;
    } else {
      color = textRgb;
    }

    let textX: number;
    let baselineY: number;

    if (placement.primaryIsAtTop) {
      textX = cell.x + padX;
      baselineY = py(cell.y + padY + size * 0.85);
    } else {
      switch (config.dayNumberPosition) {
        case "top-right":
          textX = cell.x + cell.width - padX - tw;
          baselineY = py(cell.y + padY + size * 0.85);
          break;
        case "bottom-left":
          textX = cell.x + padX;
          baselineY = py(cell.y + cell.height - padY);
          break;
        case "bottom-right":
          textX = cell.x + cell.width - padX - tw;
          baselineY = py(cell.y + cell.height - padY);
          break;
        case "center":
          textX = cell.x + (cell.width - tw) / 2;
          baselineY =
            py(cell.y + cell.height * placement.primaryCenterYFactor) -
            size * 0.34;
          break;
        case "top-left":
        default:
          textX = cell.x + padX;
          baselineY = py(cell.y + padY + size * 0.85);
          break;
      }
    }

    page.drawText(labelText, {
      x: textX,
      y: baselineY,
      size,
      font,
      color,
    });

    if (hasHoliday && cell.holidayLabel) {
      const hText = safeText(cell.holidayLabel);
      const hSize = fitFontSize(
        regularFont,
        hText,
        layout.holidayFontPt,
        cell.width - padX * 1.6,
        3.2
      );
      const hWidth = regularFont.widthOfTextAtSize(hText, hSize);

      const hX = placement.holidayCentered
        ? cell.x + (cell.width - hWidth) / 2
        : cell.x + padX * 0.85;
      const hBaseline = placement.holidayOnTop
        ? py(cell.y + padY + hSize * 0.9)
        : py(cell.y + cell.height - padY * 0.8);
      const useAccent = config.highlightWeekends && cell.isWeekend;

      page.drawText(hText, {
        x: hX,
        y: hBaseline,
        size: hSize,
        font: regularFont,
        color: useAccent ? accentRgb : holidayMutedRgb,
        opacity: 1,
      });
    }
  }

  // 5. Thin grid lines
  for (const line of layout.gridLines) {
    page.drawLine({
      start: { x: line.x1, y: py(line.y1) },
      end: { x: line.x2, y: py(line.y2) },
      thickness: 0.5,
      color: gridRgb,
    });
  }

  // 6. Thick month divider lines
  for (const line of layout.monthDividers) {
    page.drawLine({
      start: { x: line.x1, y: py(line.y1) },
      end: { x: line.x2, y: py(line.y2) },
      thickness: 1.5,
      color: accentRgb,
    });
  }

  // 7. Printable full-height dashed fold lines (no edge ticks)
  const foldLineRgb = hexToRgb("#64748B");
  for (const line of layout.foldLines) {
    page.drawLine({
      start: { x: line.x1, y: py(line.y1) },
      end: { x: line.x2, y: py(line.y2) },
      thickness: 0.75,
      color: foldLineRgb,
      dashArray: [4, 4],
      opacity: 0.8,
    });
  }

  return await pdfDoc.save();
}

export async function downloadCalendarPdf(config: CalendarConfig): Promise<void> {
  const layout = computeCalendarLayout(config);
  const bytes = await generateCalendarPdf(config);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const safeName = layout.title.replace(/[\\/:*?"<>|]+/g, "-").trim() || "Calendar";

  const a = document.createElement("a");
  a.href = url;
  a.download = `Timescape - ${safeName}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
