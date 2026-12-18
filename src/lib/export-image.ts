import {
  WEEKDAYS,
  YEAR_DAYS,
  isFutureDay,
  monthCells,
  monthRows,
  periodTitle,
  weekCells,
  type Mood,
  type View,
} from "./mood";

export const GRID_COLS = 15;

export type Labels = { months: boolean; dates: boolean; weekdays: boolean; hex: boolean };
export type Format = "story" | "lock" | "square" | "a4" | "letter";

/** Canvas size, the box the dots must fit in (clear of phone UI), and the title baseline. */
const FORMATS: Record<
  Format,
  { label: string; w: number; h: number; top: number; bottom: number; side: number; print?: string }
> = {
  story: { label: "Story 9:16", w: 1080, h: 1920, top: 400, bottom: 360, side: 120 },
  lock: { label: "Lock Screen", w: 1179, h: 2556, top: 1120, bottom: 480, side: 130 },
  square: { label: "Square post", w: 1080, h: 1080, top: 230, bottom: 90, side: 110 },
  a4: { label: "Print A4", w: 2480, h: 3508, top: 560, bottom: 320, side: 260, print: "A4" },
  letter: { label: "Print Letter", w: 2550, h: 3300, top: 540, bottom: 300, side: 260, print: "letter" },
};

export const FORMAT_OPTIONS = (Object.keys(FORMATS) as Format[]).map((f) => ({
  value: f,
  label: FORMATS[f].label,
}));

const LIGHT_INK = {
  bg: "#ffffff",
  fg: "#1c1917",
  muted: "#78716c",
  empty: "#dcdfe4",
  ring: "#9aa0a8",
};

function cssVar(name: string, fallback: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

/** Rows of day indexes (null = blank cell) for the view; shared idea with the on-screen views. */
function layoutRows(view: View, year: number, anchor: number): { cols: number; rows: (number | null)[][] } {
  const chunk = (cells: (number | null)[], n: number) =>
    Array.from({ length: Math.ceil(cells.length / n) }, (_, r) => cells.slice(r * n, r * n + n));
  if (view === "year") {
    return { cols: GRID_COLS, rows: chunk(Array.from({ length: YEAR_DAYS }, (_, i) => i), GRID_COLS) };
  }
  if (view === "month") {
    return { cols: 7, rows: chunk(monthCells(year, new Date(year, 0, anchor + 1).getMonth()), 7) };
  }
  if (view === "week") return { cols: 7, rows: [weekCells(year, anchor)] };
  return { cols: 1, rows: [[anchor]] };
}

export async function exportImage(opts: {
  moods: Mood[];
  year: number;
  view: View;
  anchor: number;
  labels: Labels;
  format: Format;
}): Promise<void> {
  const { moods, year, view, anchor, labels, format } = opts;
  const f = FORMATS[format];
  const ink = f.print
    ? LIGHT_INK
    : {
        bg: cssVar("--page", LIGHT_INK.bg),
        fg: cssVar("--foreground", LIGHT_INK.fg),
        muted: cssVar("--muted-foreground", LIGHT_INK.muted),
        empty: cssVar("--dot-empty", LIGHT_INK.empty),
        ring: cssVar("--dot-border", LIGHT_INK.ring),
      };
  // Same families the page renders with (next/font names), so canvas text matches the app.
  const heading = getComputedStyle(document.querySelector(".font-heading") ?? document.body).fontFamily;
  const sans = getComputedStyle(document.body).fontFamily;

  const { cols, rows } = layoutRows(view, year, anchor);
  const yearView = view === "year";
  const showMonths = yearView && labels.months;
  const textLines = yearView ? 0 : (labels.dates ? 1 : 0) + (labels.hex ? 1 : 0);
  const header = !yearView && view !== "day" && labels.weekdays;

  // Units: one dot + gap = 1u. Extra row space for labels under / month names above dots.
  const dotU = view === "day" ? 1 : 0.78;
  const gapU = 1 - dotU;
  const rowGapU = (showMonths ? 0.65 : gapU) + textLines * 0.36;
  const headerU = header ? 0.5 : 0;
  const boxW = f.w - 2 * f.side;
  const boxH = f.h - f.top - f.bottom;
  const day = view === "day";
  const u = Math.min(
    boxW / (cols - gapU) / (day ? 2.2 : 1),
    boxH / (headerU + rows.length * dotU + (rows.length - 1) * rowGapU + textLines * 0.36) / (day ? 1.6 : 1),
  );
  const dot = dotU * u;
  const gap = gapU * u;
  const rowGap = rowGapU * u;
  const gridW = cols * dot + (cols - 1) * gap;
  const gridH = headerU * u + rows.length * dot + (rows.length - 1) * rowGap + textLines * 0.36 * u;
  const left = (f.w - gridW) / 2;
  const top = f.top + (boxH - gridH) / 2 + headerU * u;
  const titlePx = Math.round(f.w * 0.06);
  const smallPx = Math.max(12, Math.round(0.3 * u * (day ? 0.5 : 1)));
  const monthPx = Math.round(0.5 * u);

  await Promise.all([
    document.fonts.load(`600 ${titlePx}px ${heading}`),
    document.fonts.load(`500 ${smallPx}px ${sans}`),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = f.w;
  canvas.height = f.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = ink.bg;
  ctx.fillRect(0, 0, f.w, f.h);
  ctx.textAlign = "center";
  ctx.fillStyle = ink.fg;
  ctx.font = `600 ${titlePx}px ${heading}`;
  ctx.fillText(`Dot Year · ${periodTitle(view, year, anchor)}`, f.w / 2, f.top - titlePx * 0.9);

  const cellX = (col: number) => left + col * (dot + gap);
  const rowY = (row: number) => top + row * (dot + rowGap);

  if (header) {
    ctx.font = `500 ${smallPx}px ${sans}`;
    ctx.fillStyle = ink.muted;
    WEEKDAYS.forEach((d, c) => ctx.fillText(d, cellX(c) + dot / 2, top - headerU * u * 0.35));
  }

  const now = new Date();
  ctx.lineWidth = Math.max(1.5, u * 0.04);
  rows.forEach((row, r) =>
    row.forEach((i, c) => {
      if (i === null) return;
      const cx = cellX(c) + dot / 2;
      const cy = rowY(r) + dot / 2;
      ctx.beginPath();
      if (isFutureDay(year, i, now)) {
        ctx.arc(cx, cy, dot / 2 - ctx.lineWidth / 2, 0, Math.PI * 2);
        ctx.strokeStyle = ink.ring;
        ctx.stroke();
      } else {
        ctx.arc(cx, cy, dot / 2, 0, Math.PI * 2);
        ctx.fillStyle = moods[i] ?? ink.empty;
        ctx.fill();
      }
      if (textLines) {
        ctx.font = `500 ${smallPx}px ${sans}`;
        ctx.fillStyle = ink.muted;
        let y = rowY(r) + dot + smallPx * 1.25;
        if (labels.dates) {
          ctx.fillText(String(new Date(year, 0, i + 1).getDate()), cx, y);
          y += smallPx * 1.2;
        }
        if (labels.hex && moods[i]) ctx.fillText(moods[i].toUpperCase(), cx, y);
      }
    }),
  );

  if (showMonths) {
    ctx.textAlign = "left";
    ctx.font = `500 ${monthPx}px ${sans}`;
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = ink.muted;
    ctx.strokeStyle = ink.muted;
    ctx.lineWidth = Math.max(2, u * 0.06);
    for (const { start, label } of monthRows(year)) {
      const x = cellX(start % GRID_COLS);
      const y = rowY(Math.floor(start / GRID_COLS));
      ctx.fillText(label, x, y - rowGap * 0.2);
      if (start === 0) continue;
      const sx = x - gap / 2;
      ctx.beginPath();
      ctx.moveTo(sx - dot * 0.15, y + dot * 1.1);
      ctx.lineTo(sx + dot * 0.15, y - dot * 0.1);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) return;
  const name = `dot-year-${periodTitle(view, year, anchor).toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${format}.png`;

  if (f.print) {
    printImage(blob, f.print);
    return;
  }

  const file = new File([blob], name, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "Dot Year" });
      return;
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
    }
  }
  download(blob, name);
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/** Opens the page-sized image in a new tab and starts the print dialog (Save as PDF lives there). */
function printImage(blob: Blob, size: string) {
  const url = URL.createObjectURL(blob);
  const w = window.open("", "_blank");
  if (!w) {
    download(blob, "dot-year-print.png");
    return;
  }
  w.document.write(
    `<!doctype html><title>Dot Year</title><style>@page{size:${size};margin:0}html,body{margin:0}img{display:block;width:100%;height:100vh;object-fit:contain}</style>` +
      `<img src="${url}" onload="setTimeout(function(){print()},150)">`,
  );
  w.document.close();
}
