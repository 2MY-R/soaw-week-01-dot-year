import { YEAR_DAYS, monthRows, type Mood } from "./mood";

export type View = "grid" | "months";
export const GRID_COLS = 15;

function cssVar(name: string, fallback: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

/** Draws the year in the active view and theme, then shares (phones) or downloads it. */
export async function exportPng(moods: Mood[], year: number, view: View): Promise<void> {
  const bg = cssVar("--page", "#f6f7f9");
  const fg = cssVar("--foreground", "#1c1917");
  const muted = cssVar("--muted-foreground", "#78716c");
  const empty = cssVar("--dot-empty", "#dfe1e5");

  const dot = 14;
  const gap = 4;
  const pad = 24;
  const titleH = 36;
  const labelW = view === "months" ? 34 : 0;
  const rows = view === "months" ? monthRows(year) : null;
  const cols = rows ? 31 : GRID_COLS;
  const rowCount = rows ? rows.length : Math.ceil(YEAR_DAYS / GRID_COLS);
  const width = pad * 2 + labelW + cols * dot + (cols - 1) * gap;
  const height = pad * 2 + titleH + rowCount * dot + (rowCount - 1) * gap;

  const canvas = document.createElement("canvas");
  canvas.width = width * 2;
  canvas.height = height * 2;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(2, 2);

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = fg;
  ctx.font = "600 18px system-ui, sans-serif";
  ctx.fillText(`Dot Year ${year}`, pad, pad + 18);

  const top = pad + titleH;
  const drawDot = (i: number, col: number, row: number) => {
    const x = pad + labelW + col * (dot + gap) + dot / 2;
    const y = top + row * (dot + gap) + dot / 2;
    ctx.beginPath();
    ctx.arc(x, y, dot / 2, 0, Math.PI * 2);
    ctx.fillStyle = moods[i] ?? empty;
    ctx.fill();
  };

  if (rows) {
    ctx.font = "500 11px system-ui, sans-serif";
    rows.forEach((r, row) => {
      ctx.fillStyle = muted;
      ctx.fillText(r.label, pad, top + row * (dot + gap) + dot / 2 + 4);
      for (let i = r.start; i < r.end; i++) drawDot(i, i - r.start, row);
    });
  } else {
    for (let i = 0; i < YEAR_DAYS; i++) drawDot(i, i % GRID_COLS, Math.floor(i / GRID_COLS));
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) return;
  const name = `dot-year-${year}.png`;
  const file = new File([blob], name, { type: "image/png" });

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: `Dot Year ${year}` });
      return;
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
