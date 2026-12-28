import { getUsHolidaysForRange } from "./holidays";
import {
  MONTH_ABBR,
  addDays,
  formatIsoDate,
  getAutoCalendarTitle,
  getDayOfWeek,
  validateDateRange,
} from "./presets";
import { blendHexWithWhite, getThemeById } from "./themes";
import {
  PAPER_SIZES,
  WEEKDAY_LABELS,
  type CalendarConfig,
  type CalendarTheme,
  type ResolvedColumns,
  type ResolvedOrientation,
  type ResolvedTitlePlacement,
  type SupportedFontFamily,
} from "./types";

export interface LayoutLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface LayoutCell {
  isoDate: string;
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  dayOfWeek: number; // 0=Sun..6=Sat
  inRange: boolean;
  isFirstOfMonth: boolean;
  isWeekend: boolean;
  monthLabel: string; // e.g. "Jan"
  holidayLabel: string | null;
  colIndex: number; // 0..resolvedColumns-1
  rowIndex: number; // 0..rowsPerCol-1 (includes top_row offset in col 0 if present)
  dayCol: number; // 0..6
  x: number;
  y: number;
  width: number;
  height: number;
  bgColor: string | null;
  isSuppressedByTitle: boolean;
}

export interface LayoutColumn {
  colIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
  dowHeaderY: number;
  dowHeaderHeight: number;
  gridX: number;
  gridY: number;
  gridWidth: number;
  gridHeight: number;
  rowCount: number;
}

export interface LayoutTitleBanner {
  placement: Exclude<ResolvedTitlePlacement, "off">;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSizePt: number;
}

export interface CalendarLayout {
  valid: boolean;
  error?: string;
  title: string;
  theme: CalendarTheme;
  pageWidthPt: number;
  pageHeightPt: number;
  marginPt: number;
  gutterPt: number;
  resolvedOrientation: ResolvedOrientation;
  resolvedColumns: ResolvedColumns;
  resolvedTitlePlacement: ResolvedTitlePlacement;
  titleFallbackNote: string | null;
  totalWeeks: number;
  rowsPerCol: number;
  spanDays: number;
  preStartEmptyCount: number;
  postEndEmptyCount: number;
  weekdayLabels: readonly string[];
  cellWidthPt: number;
  cellHeightPt: number;
  dayFontPt: number;
  monthFontPt: number;
  dowFontPt: number;
  holidayFontPt: number;
  columns: LayoutColumn[];
  cells: LayoutCell[];
  gridLines: LayoutLine[];
  monthDividers: LayoutLine[];
  foldLines: LayoutLine[];
  titleBanner: LayoutTitleBanner | null;
}

interface RawDay {
  isoDate: string;
  year: number;
  month: number;
  day: number;
  dayOfWeek: number;
  inRange: boolean;
  isFirstOfMonth: boolean;
  isWeekend: boolean;
  monthLabel: string;
  holidayLabel: string | null;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function resolveAutoColumns(totalWeeks: number): ResolvedColumns {
  if (totalWeeks <= 18) return 1;
  if (totalWeeks <= 32) return 2;
  if (totalWeeks <= 60) return 3;
  return 4;
}

export function estimateTitleEmWidth(
  text: string,
  fontFamily: SupportedFontFamily
): number {
  if (!text) return 0;
  if (fontFamily === "JetBrains Mono") {
    return text.length * 0.62;
  }
  let em = 0;
  for (const ch of text) {
    if (ch === " ") em += 0.28;
    else if ("ilIjtfr.,;:'!|()[]".includes(ch)) em += 0.36;
    else if ("mwMW@%&—".includes(ch)) em += 0.90;
    else if (ch >= "A" && ch <= "Z") em += 0.70;
    else if (ch >= "0" && ch <= "9") em += 0.59;
    else if (ch === "–") em += 0.56;
    else em += 0.57;
  }
  const familyFactor =
    fontFamily === "Lora" || fontFamily === "Merriweather" ? 1.06 : 1.0;
  return em * familyFactor;
}

export function estimateTitleWidthPt(
  text: string,
  fontFamily: SupportedFontFamily,
  fontSizePt: number
): number {
  return estimateTitleEmWidth(text, fontFamily) * fontSizePt;
}

function fitTitleBannerFontPt(
  text: string,
  fontFamily: SupportedFontFamily,
  targetFontPt: number,
  boxWidthPt: number,
  minFontPt = 6.5
): number {
  const emWidth = estimateTitleEmWidth(text, fontFamily);
  if (emWidth <= 0) return targetFontPt;
  const usableWidthPt = Math.max(20, boxWidthPt - 10);
  const maxFitPt = usableWidthPt / emWidth;
  if (maxFitPt >= targetFontPt) return targetFontPt;
  return Math.max(minFontPt, maxFitPt);
}

export function computeCalendarLayout(config: CalendarConfig): CalendarLayout {
  const theme = getThemeById(config.themeId);
  const paper = PAPER_SIZES[config.paperSize] ?? PAPER_SIZES.letter;
  const check = validateDateRange(config.startDate, config.endDate);
  const fallbackTitle =
    config.customTitle.trim() ||
    getAutoCalendarTitle(config.startDate, config.endDate, config.preset);

  if (!check.valid) {
    return {
      valid: false,
      error: check.error,
      title: fallbackTitle,
      theme,
      pageWidthPt: paper.heightPt,
      pageHeightPt: paper.widthPt,
      marginPt: config.marginIn * 72,
      gutterPt: 0,
      resolvedOrientation: "landscape",
      resolvedColumns: 3,
      resolvedTitlePlacement: "off",
      titleFallbackNote: null,
      totalWeeks: 0,
      rowsPerCol: 0,
      spanDays: 0,
      preStartEmptyCount: 0,
      postEndEmptyCount: 0,
      weekdayLabels: WEEKDAY_LABELS[config.weekStart][config.weekdayStyle],
      cellWidthPt: 0,
      cellHeightPt: 0,
      dayFontPt: 8,
      monthFontPt: 11,
      dowFontPt: 8,
      holidayFontPt: 5,
      columns: [],
      cells: [],
      gridLines: [],
      monthDividers: [],
      foldLines: [],
      titleBanner: null,
    };
  }

  const { start, end, spanDays } = check;

  // Build week-aligned grid
  const startDow = getDayOfWeek(start); // 0=Sun..6=Sat
  const endDow = getDayOfWeek(end);
  const weekStartOffset = config.weekStart === "monday" ? (startDow + 6) % 7 : startDow;
  const weekEndOffset =
    config.weekStart === "monday" ? 6 - ((endDow + 6) % 7) : 6 - endDow;

  const gridStart = addDays(start, -weekStartOffset);
  const gridEnd = addDays(end, weekEndOffset);

  const holidays = config.showHolidays
    ? getUsHolidaysForRange(gridStart.year, gridEnd.year)
    : new Map<string, string>();

  const weeks: RawDay[][] = [];
  let cursor = gridStart;
  let currentWeek: RawDay[] = [];

  while (true) {
    const iso = formatIsoDate(cursor);
    const inRange = iso >= config.startDate && iso <= config.endDate;
    const dow = getDayOfWeek(cursor);
    const isWeekend = dow === 0 || dow === 6;

    currentWeek.push({
      isoDate: iso,
      year: cursor.year,
      month: cursor.month,
      day: cursor.day,
      dayOfWeek: dow,
      inRange,
      isFirstOfMonth: cursor.day === 1,
      isWeekend,
      monthLabel: MONTH_ABBR[cursor.month - 1],
      holidayLabel: holidays.get(iso) ?? null,
    });

    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }

    if (iso === formatIsoDate(gridEnd)) break;
    cursor = addDays(cursor, 1);
  }

  const totalWeeks = weeks.length;
  const preStartEmptyCount = weeks[0]?.filter((d) => !d.inRange).length ?? 0;
  const postEndEmptyCount = weeks[totalWeeks - 1]?.filter((d) => !d.inRange).length ?? 0;

  // Resolve columns & orientation
  const resolvedColumns: ResolvedColumns =
    config.columns === "auto" ? resolveAutoColumns(totalWeeks) : config.columns;
  const resolvedOrientation: ResolvedOrientation =
    config.orientation === "auto"
      ? resolvedColumns === 1
        ? "portrait"
        : "landscape"
      : config.orientation;

  const pageWidthPt =
    resolvedOrientation === "landscape"
      ? Math.max(paper.widthPt, paper.heightPt)
      : Math.min(paper.widthPt, paper.heightPt);
  const pageHeightPt =
    resolvedOrientation === "landscape"
      ? Math.min(paper.widthPt, paper.heightPt)
      : Math.max(paper.widthPt, paper.heightPt);

  // Page geometry: for 2+ columns, divide the physical sheet into mathematically equal
  // panels so bi-folding and tri-folding land squarely on the dashed fold lines.
  const marginPt = clamp(config.marginIn, 0.15, 1.0) * 72;
  const usableHeightPt = pageHeightPt - marginPt * 2;

  const panelWidthPt = pageWidthPt / resolvedColumns;
  const panelPadX =
    resolvedColumns >= 2
      ? Math.min(marginPt, panelWidthPt * 0.14)
      : marginPt;
  const horizontalOriginX = panelPadX;
  const usableWidthPt = pageWidthPt - panelPadX * 2;
  const gutterPt = resolvedColumns >= 2 ? panelPadX * 2 : 0;
  const colWidthPt = panelWidthPt - panelPadX * 2;
  const cellWidthPt = colWidthPt / 7;

  // Resolve title placement
  let resolvedTitlePlacement: ResolvedTitlePlacement = "header";
  let titleFallbackNote: string | null = null;

  if (config.titlePlacement === "off" || !fallbackTitle.trim()) {
    resolvedTitlePlacement = "off";
  } else if (config.titlePlacement === "auto") {
    const baseRows = Math.ceil(totalWeeks / resolvedColumns);
    const rowsWithTopBanner = Math.ceil((totalWeeks + 1) / resolvedColumns);
    const hasFreeTopRow =
      resolvedColumns >= 2 && rowsWithTopBanner === baseRows;

    const baseDowHeaderHeightPt = clamp(usableHeightPt * 0.036, 15, 24);
    const baseCellHeightPt = (usableHeightPt - baseDowHeaderHeightPt) / baseRows;
    const baseMinDim = Math.min(cellWidthPt, baseCellHeightPt);
    const baseMonthFontPt = clamp(baseMinDim * 0.42, 7.5, 16);

    const titleEmWidth = estimateTitleEmWidth(fallbackTitle, config.fontFamily);
    const preWidthPt = preStartEmptyCount * cellWidthPt;
    const postWidthPt = postEndEmptyCount * cellWidthPt;
    const preTargetFontPt = clamp(
      Math.min(baseCellHeightPt * 0.44, preWidthPt * 0.14),
      7.5,
      16
    );
    const preMaxFitFontPt =
      preStartEmptyCount > 0 && titleEmWidth > 0
        ? Math.max(0, preWidthPt - 10) / titleEmWidth
        : 0;
    const topMaxFitFontPt =
      titleEmWidth > 0 ? Math.max(0, colWidthPt - 10) / titleEmWidth : 0;
    const postMaxFitFontPt =
      postEndEmptyCount > 0 && titleEmWidth > 0
        ? Math.max(0, postWidthPt - 10) / titleEmWidth
        : 0;

    const inlineMinComfortPt = Math.max(8.5, baseMonthFontPt * 0.80);
    const topMinComfortPt = Math.max(9.0, baseMonthFontPt * 0.82);

    if (preStartEmptyCount >= 4 && preMaxFitFontPt >= preTargetFontPt) {
      resolvedTitlePlacement = "pre_start";
    } else if (hasFreeTopRow && topMaxFitFontPt >= topMinComfortPt) {
      resolvedTitlePlacement = "top_row";
    } else if (preStartEmptyCount >= 3 && preMaxFitFontPt >= inlineMinComfortPt) {
      resolvedTitlePlacement = "pre_start";
    } else if (postEndEmptyCount >= 3 && postMaxFitFontPt >= inlineMinComfortPt) {
      resolvedTitlePlacement = "end";
    } else {
      resolvedTitlePlacement = "header";
    }
  } else if (config.titlePlacement === "pre_start") {
    if (preStartEmptyCount >= 1) {
      resolvedTitlePlacement = "pre_start";
    } else {
      resolvedTitlePlacement = "header";
      titleFallbackNote = "No empty cells before start date; placed title in header.";
    }
  } else if (config.titlePlacement === "end") {
    if (postEndEmptyCount >= 1) {
      resolvedTitlePlacement = "end";
    } else {
      resolvedTitlePlacement = "header";
      titleFallbackNote = "No empty cells after end date; placed title in header.";
    }
  } else {
    resolvedTitlePlacement = config.titlePlacement;
  }

  const slotCount =
    totalWeeks + (resolvedTitlePlacement === "top_row" ? 1 : 0);
  const rowsPerCol = Math.ceil(slotCount / resolvedColumns);

  const headerGapPt = resolvedTitlePlacement === "header" ? 6 : 0;
  const headerHeightPt =
    resolvedTitlePlacement === "header"
      ? clamp(usableHeightPt * 0.052, 22, 34)
      : 0;

  const gridTopPt = marginPt + headerHeightPt + headerGapPt;
  const availableColHeightPt = usableHeightPt - headerHeightPt - headerGapPt;

  const dowHeaderHeightPt = clamp(availableColHeightPt * 0.036, 15, 24);
  const bodyHeightPt = availableColHeightPt - dowHeaderHeightPt;
  const cellHeightPt = bodyHeightPt / rowsPerCol;

  // Font sizing responsive to cell geometry & user scale
  const scaleFactor =
    config.fontScale === "compact" ? 0.88 : config.fontScale === "large" ? 1.14 : 1.0;

  const minDim = Math.min(cellWidthPt, cellHeightPt);
  const dayFontPt = clamp(minDim * 0.30 * scaleFactor, 5.5, 13);
  const monthFontPt = clamp(minDim * 0.42 * scaleFactor, 7.5, 16);
  const dowFontPt = clamp(
    Math.min(dowHeaderHeightPt * 0.48, cellWidthPt * 0.28) * scaleFactor,
    6,
    11.5
  );
  const holidayFontPt = clamp(cellHeightPt * 0.16 * scaleFactor, 3.8, 7);

  // Build column descriptors centered cleanly within each equal physical panel
  const columns: LayoutColumn[] = [];
  for (let c = 0; c < resolvedColumns; c++) {
    const colX = c * panelWidthPt + panelPadX;
    const startSlot = c * rowsPerCol;
    const endSlot = Math.min(slotCount, (c + 1) * rowsPerCol);
    const rowCount = Math.max(0, endSlot - startSlot);
    columns.push({
      colIndex: c,
      x: colX,
      y: gridTopPt,
      width: colWidthPt,
      height: dowHeaderHeightPt + rowCount * cellHeightPt,
      dowHeaderY: gridTopPt,
      dowHeaderHeight: dowHeaderHeightPt,
      gridX: colX,
      gridY: gridTopPt + dowHeaderHeightPt,
      gridWidth: colWidthPt,
      gridHeight: rowCount * cellHeightPt,
      rowCount,
    });
  }

  // Place week rows and cells
  const weekSlotOffset = resolvedTitlePlacement === "top_row" ? 1 : 0;
  const cells: LayoutCell[] = [];
  const cellLookup = new Map<string, LayoutCell>();
  const weekendFill = config.weekendShading
    ? blendHexWithWhite(theme.accent, config.weekendShadeStrength)
    : null;

  for (let w = 0; w < totalWeeks; w++) {
    const slot = w + weekSlotOffset;
    const colIndex = Math.floor(slot / rowsPerCol);
    const rowIndex = slot % rowsPerCol;
    const col = columns[colIndex];
    const rowY = col.gridY + rowIndex * cellHeightPt;

    for (let d = 0; d < 7; d++) {
      const raw = weeks[w][d];
      const cellX = col.gridX + d * cellWidthPt;

      const isSuppressedByTitle =
        (resolvedTitlePlacement === "pre_start" && w === 0 && !raw.inRange) ||
        (resolvedTitlePlacement === "end" && w === totalWeeks - 1 && !raw.inRange);

      let bgColor: string | null = null;
      if (!isSuppressedByTitle && (raw.inRange || config.showOverflowDays)) {
        if (weekendFill && raw.isWeekend) {
          bgColor = weekendFill;
        }
      }

      const cell: LayoutCell = {
        ...raw,
        colIndex,
        rowIndex,
        dayCol: d,
        x: cellX,
        y: rowY,
        width: cellWidthPt,
        height: cellHeightPt,
        bgColor,
        isSuppressedByTitle,
      };
      cells.push(cell);
      cellLookup.set(`${colIndex}:${rowIndex}:${d}`, cell);
    }
  }

  // Title banner geometry
  let titleBanner: LayoutTitleBanner | null = null;
  if (resolvedTitlePlacement === "header") {
    const targetFontPt = clamp(headerHeightPt * 0.68, 12, 24);
    const fontSizePt = fitTitleBannerFontPt(
      fallbackTitle,
      config.fontFamily,
      targetFontPt,
      usableWidthPt,
      6.5
    );
    titleBanner = {
      placement: "header",
      text: fallbackTitle,
      x: horizontalOriginX,
      y: marginPt,
      width: usableWidthPt,
      height: headerHeightPt,
      fontSizePt,
    };
  } else if (resolvedTitlePlacement === "top_row") {
    const col0 = columns[0];
    const targetFontPt = clamp(cellHeightPt * 0.50, 9, 19);
    const fontSizePt = fitTitleBannerFontPt(
      fallbackTitle,
      config.fontFamily,
      targetFontPt,
      col0.gridWidth,
      6.5
    );
    titleBanner = {
      placement: "top_row",
      text: fallbackTitle,
      x: col0.gridX,
      y: col0.gridY,
      width: col0.gridWidth,
      height: cellHeightPt,
      fontSizePt,
    };
  } else if (resolvedTitlePlacement === "pre_start") {
    const col0 = columns[0];
    const rowIdx = weekSlotOffset;
    const y = col0.gridY + rowIdx * cellHeightPt;
    const width = preStartEmptyCount * cellWidthPt;
    const targetFontPt = clamp(
      Math.min(cellHeightPt * 0.44, width * 0.14),
      7.5,
      16
    );
    const fontSizePt = fitTitleBannerFontPt(
      fallbackTitle,
      config.fontFamily,
      targetFontPt,
      width,
      6.5
    );
    titleBanner = {
      placement: "pre_start",
      text: fallbackTitle,
      x: col0.gridX,
      y,
      width,
      height: cellHeightPt,
      fontSizePt,
    };
  } else if (resolvedTitlePlacement === "end") {
    const lastSlot = totalWeeks - 1 + weekSlotOffset;
    const lastColIdx = Math.floor(lastSlot / rowsPerCol);
    const lastRowIdx = lastSlot % rowsPerCol;
    const lastCol = columns[lastColIdx];
    const startDayCol = 7 - postEndEmptyCount;
    const x = lastCol.gridX + startDayCol * cellWidthPt;
    const y = lastCol.gridY + lastRowIdx * cellHeightPt;
    const width = postEndEmptyCount * cellWidthPt;
    const targetFontPt = clamp(
      Math.min(cellHeightPt * 0.44, width * 0.14),
      7.5,
      16
    );
    const fontSizePt = fitTitleBannerFontPt(
      fallbackTitle,
      config.fontFamily,
      targetFontPt,
      width,
      6.5
    );
    titleBanner = {
      placement: "end",
      text: fallbackTitle,
      x,
      y,
      width,
      height: cellHeightPt,
      fontSizePt,
    };
  }

  // Thin grid lines for every column
  const gridLines: LayoutLine[] = [];
  for (const col of columns) {
    const boxX = col.x;
    const boxY = col.dowHeaderY;
    const boxW = col.width;
    const boxH = col.dowHeaderHeight + col.gridHeight;

    for (let r = 0; r <= col.rowCount; r++) {
      const ly = col.gridY + r * cellHeightPt;
      gridLines.push({ x1: boxX, y1: ly, x2: boxX + boxW, y2: ly });
    }
    gridLines.push({ x1: boxX, y1: boxY, x2: boxX + boxW, y2: boxY });
    gridLines.push({ x1: boxX, y1: boxY, x2: boxX, y2: boxY + boxH });
    gridLines.push({ x1: boxX + boxW, y1: boxY, x2: boxX + boxW, y2: boxY + boxH });

    for (let d = 1; d < 7; d++) {
      const lx = col.gridX + d * cellWidthPt;
      gridLines.push({
        x1: lx,
        y1: col.dowHeaderY,
        x2: lx,
        y2: col.dowHeaderY + col.dowHeaderHeight,
      });

      for (let r = 0; r < col.rowCount; r++) {
        const isTopRowMerged =
          resolvedTitlePlacement === "top_row" && col.colIndex === 0 && r === 0;
        const leftCell = cellLookup.get(`${col.colIndex}:${r}:${d - 1}`);
        const rightCell = cellLookup.get(`${col.colIndex}:${r}:${d}`);
        const isInsideMergedTitle =
          isTopRowMerged ||
          (leftCell?.isSuppressedByTitle && rightCell?.isSuppressedByTitle);

        if (!isInsideMergedTitle) {
          const ry = col.gridY + r * cellHeightPt;
          gridLines.push({ x1: lx, y1: ry, x2: lx, y2: ry + cellHeightPt });
        }
      }
    }
  }

  // Month dividers (horizontal or stepped)
  const monthDividers: LayoutLine[] = [];
  if (config.monthDividerStyle !== "none") {
    for (const cell of cells) {
      if (cell.isSuppressedByTitle) continue;
      if (!cell.inRange && !config.showOverflowDays) continue;

      if (cell.day >= 1 && cell.day <= 7) {
        const isFirstTopRowOfCol = cell.rowIndex === 0;
        const shouldDrawTop = cell.inRange || !isFirstTopRowOfCol;

        if (shouldDrawTop) {
          monthDividers.push({
            x1: cell.x,
            y1: cell.y,
            x2: cell.x + cell.width,
            y2: cell.y,
          });
        }
      }

      // Stepped vertical jog on the left edge of the 1st of the month when it's mid-week
      // Also draws adjacent to pre_start Calendar Title cells (e.g. "2021" | Jan)
      if (
        config.monthDividerStyle === "stepped" &&
        cell.isFirstOfMonth &&
        cell.dayCol > 0
      ) {
        const prevCell = cellLookup.get(
          `${cell.colIndex}:${cell.rowIndex}:${cell.dayCol - 1}`
        );
        if (
          prevCell &&
          (cell.inRange ||
            (!prevCell.isSuppressedByTitle &&
              (prevCell.inRange || config.showOverflowDays)))
        ) {
          monthDividers.push({
            x1: cell.x,
            y1: cell.y,
            x2: cell.x,
            y2: cell.y + cell.height,
          });
        }
      }
    }
  }

  // Subtle full-height dashed fold lines at exact equal physical panel divisions
  const foldLines: LayoutLine[] = [];
  if (config.showFoldLines && resolvedColumns >= 2) {
    for (let c = 0; c < resolvedColumns - 1; c++) {
      const fx = (c + 1) * panelWidthPt;
      foldLines.push({
        x1: fx,
        y1: 0,
        x2: fx,
        y2: pageHeightPt,
      });
    }
  }

  return {
    valid: true,
    title: fallbackTitle,
    theme,
    pageWidthPt,
    pageHeightPt,
    marginPt,
    gutterPt,
    resolvedOrientation,
    resolvedColumns,
    resolvedTitlePlacement,
    titleFallbackNote,
    totalWeeks,
    rowsPerCol,
    spanDays,
    preStartEmptyCount,
    postEndEmptyCount,
    weekdayLabels: WEEKDAY_LABELS[config.weekStart][config.weekdayStyle],
    cellWidthPt,
    cellHeightPt,
    dayFontPt,
    monthFontPt,
    dowFontPt,
    holidayFontPt,
    columns,
    cells,
    gridLines,
    monthDividers,
    foldLines,
    titleBanner,
  };
}
