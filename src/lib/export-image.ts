import { YEAR_DAYS, isFutureDay, monthRows, type Mood } from "./mood";

export type View = "grid" | "months";
export const GRID_COLS = 15;
/** 9:16 portrait, the Stories / Reels / TikTok / Shorts size. */
const STORY = { width: 1080, height: 1920 };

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
  const months = view === "months";
  const rows = Math.ceil(YEAR_DAYS / GRID_COLS);
  // Layout in "units" of one dot + gap, scaled to fit the area between the story safe zones.
  const dotU = 0.78;
  const gapU = 1 - dotU;
  const rowGapU = months ? 0.65 : gapU;
  const areaTop = 400;
  const areaW = STORY.width - 2 * 120;
  const areaH = STORY.height - areaTop - 360;
  const u = Math.min(
    areaW / (GRID_COLS - gapU),
    areaH / (rows * dotU + (rows - 1) * rowGapU),
  );
  const dot = dotU * u;
  const gap = gapU * u;
  const rowGap = rowGapU * u;
  const gridW = GRID_COLS * dot + (GRID_COLS - 1) * gap;
  const gridH = rows * dot + (rows - 1) * rowGap;
  const left = (STORY.width - gridW) / 2;
  const top = areaTop + (areaH - gridH) / 2;
  const labelPx = Math.round(0.5 * u);

  await Promise.all([
    document.fonts.load(`600 72px ${heading}`),
    document.fonts.load(`500 ${labelPx}px ${sans}`),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = STORY.width;
  canvas.height = STORY.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, STORY.width, STORY.height);
  ctx.fillStyle = fg;
  ctx.font = `600 72px ${heading}`;
  ctx.textAlign = "center";
  ctx.fillText(`Dot Year ${year}`, STORY.width / 2, 320);
  ctx.textAlign = "left";

  const cell = (i: number) => ({
    x: left + (i % GRID_COLS) * (dot + gap),
    y: top + Math.floor(i / GRID_COLS) * (dot + rowGap),
  });

  const now = new Date();
  const ring = cssVar("--dot-border", "#8a8f98");
  ctx.lineWidth = Math.max(1.5, u * 0.04);
  for (let i = 0; i < YEAR_DAYS; i++) {
    const { x, y } = cell(i);
    ctx.beginPath();
    if (isFutureDay(year, i, now)) {
      ctx.arc(x + dot / 2, y + dot / 2, dot / 2 - ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.strokeStyle = ring;
      ctx.stroke();
    } else {
      ctx.arc(x + dot / 2, y + dot / 2, dot / 2, 0, Math.PI * 2);
      ctx.fillStyle = moods[i] ?? empty;
      ctx.fill();
    }
  }

  if (months) {
    ctx.font = `500 ${labelPx}px ${sans}`;
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = muted;
    ctx.strokeStyle = muted;
    ctx.lineWidth = Math.max(2, u * 0.06);
    for (const { start, label } of monthRows(year)) {
      const { x, y } = cell(start);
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
