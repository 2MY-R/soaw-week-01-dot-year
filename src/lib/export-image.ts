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
  // Same families the page renders with (next/font names), so canvas text matches the app.
  const heading = getComputedStyle(document.querySelector(".font-heading") ?? document.body).fontFamily;
  const sans = getComputedStyle(document.body).fontFamily;
  await Promise.all([
    document.fonts.load(`600 18px ${heading}`),
    document.fonts.load(`500 8px ${sans}`),
  ]);

  const months = view === "months";
  const dot = 14;
  const gap = 4;
  const rowGap = months ? 14 : gap;
  const pad = 24;
  const titleH = months ? 46 : 36;
  const rowCount = Math.ceil(YEAR_DAYS / GRID_COLS);
  const width = pad * 2 + GRID_COLS * dot + (GRID_COLS - 1) * gap;
  const height = pad * 2 + titleH + rowCount * dot + (rowCount - 1) * rowGap;

  const canvas = document.createElement("canvas");
  canvas.width = width * 2;
  canvas.height = height * 2;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(2, 2);

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = fg;
  ctx.font = `600 18px ${heading}`;
  ctx.fillText(`Dot Year ${year}`, pad, pad + 18);

  const top = pad + titleH;
  for (let i = 0; i < YEAR_DAYS; i++) {
    const x = pad + (i % GRID_COLS) * (dot + gap);
    const y = top + Math.floor(i / GRID_COLS) * (dot + rowGap);
    ctx.beginPath();
    ctx.arc(x + dot / 2, y + dot / 2, dot / 2, 0, Math.PI * 2);
    ctx.fillStyle = moods[i] ?? empty;
    ctx.fill();
  }

  if (months) {
    ctx.font = `500 8px ${sans}`;
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = muted;
    ctx.strokeStyle = muted;
    ctx.lineWidth = 1;
    for (const { start, label } of monthRows(year)) {
      const x = pad + (start % GRID_COLS) * (dot + gap);
      const y = top + Math.floor(start / GRID_COLS) * (dot + rowGap);
      ctx.fillText(label, x, y - 4);
      if (start === 0) continue;
      ctx.beginPath();
      ctx.moveTo(x - gap / 2 - 2, y + dot + 2);
      ctx.lineTo(x - gap / 2 + 2, y - 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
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
