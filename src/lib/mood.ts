/** Day colour; `null` = unset / cleared. Any CSS colour string. */
export type Mood = string | null;

export const YEAR_DAYS = 365;

/** shortcut: day N = Jan 1 + N; leap years end on Dec 30 until we add day 366 */
export function dayParts(year: number, index: number): { day: number; date: string } {
  const d = new Date(year, 0, index + 1);
  return {
    day: index + 1,
    date: d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
  };
}

export function dayLabel(year: number, index: number): string {
  const { day, date } = dayParts(year, index);
  return `${date} · day ${day}`;
}

/** Years with a grid for this account: sign-up year → now, newest first. */
export function yearsSince(createdAt: string | undefined, now: Date): number[] {
  const current = now.getFullYear();
  const parsed = createdAt ? new Date(createdAt).getFullYear() : current;
  const first = Number.isNaN(parsed) ? current : Math.min(parsed, current);
  return Array.from({ length: current - first + 1 }, (_, i) => current - i);
}

/** Day index of `now` within `year`, or -1 when `now` is another year. */
export function todayIndex(year: number, now: Date): number {
  if (now.getFullYear() !== year) return -1;
  const midnight = new Date(year, now.getMonth(), now.getDate());
  return Math.round((midnight.getTime() - new Date(year, 0, 1).getTime()) / 86_400_000);
}

export function isFutureDay(year: number, index: number, now: Date): boolean {
  const current = now.getFullYear();
  if (year !== current) return year > current;
  return index > todayIndex(year, now);
}

export type MonthRow = { label: string; start: number; end: number };

/** Index ranges [start, end) per month, clamped to the 365-dot year. */
export function monthRows(year: number): MonthRow[] {
  return Array.from({ length: 12 }, (_, m) => {
    const start = todayIndex(year, new Date(year, m, 1));
    const end = Math.min(todayIndex(year, new Date(year, m + 1, 0)) + 1, YEAR_DAYS);
    const label = new Date(year, m, 1).toLocaleDateString("en-GB", { month: "short" });
    return { label, start, end };
  });
}

/** Must match the CSS `conic-gradient` stops so swatch ≡ colour under the handle. */
export const WHEEL_SAT = 0.85;
export const WHEEL_LIGHT = 0.48;
export const WHEEL_INNER = 0.22;

export type WheelPick = { colour: string; x: number; y: number };

/** Hue wheel ring → colour + indicator (% of box). Centre is ignored (swatch). */
export function pickFromWheelPoint(
  dx: number,
  dy: number,
  radius: number,
): WheelPick | null {
  const dist = Math.hypot(dx, dy);
  if (dist < radius * WHEEL_INNER || dist > radius) return null;
  const angle = Math.atan2(dy, dx);
  const hue = (((angle * 180) / Math.PI + 90) % 360 + 360) % 360;
  const r = dist / radius;
  return {
    colour: hslToHex(hue, WHEEL_SAT, WHEEL_LIGHT),
    x: 50 + Math.cos(angle) * r * 50,
    y: 50 + Math.sin(angle) * r * 50,
  };
}

/** Place the wheel indicator for an existing hex (hue only; mid-ring). */
export function indicatorFromColour(hex: string): { x: number; y: number } | null {
  const hsl = hexToHsl(hex);
  if (!hsl) return null;
  const angle = ((hsl.h - 90) * Math.PI) / 180;
  const r = (WHEEL_INNER + 1) / 2;
  return {
    x: 50 + Math.cos(angle) * r * 50,
    y: 50 + Math.sin(angle) * r * 50,
  };
}

export function wheelGradientCss(): string {
  const stops = Array.from({ length: 37 }, (_, i) => {
    const h = i * 10;
    return `hsl(${h} ${WHEEL_SAT * 100}% ${WHEEL_LIGHT * 100}%)`;
  });
  return `conic-gradient(from -90deg, ${stops.join(", ")})`;
}

function hslToHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const to = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`;
}

function hexToHsl(hex: string): { h: number; s: number; l: number } | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return { h, s, l };
}

export function emptyYear(): Mood[] {
  return Array.from({ length: YEAR_DAYS }, () => null);
}

function isMood(value: unknown): value is Mood {
  if (value === null) return true;
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);
}

/** Accepts JSON string, jsonb array, or null. Corrupt → empty year. */
export function parseMoods(raw: unknown): Mood[] {
  if (raw === null || raw === undefined) return emptyYear();
  if (typeof raw === "string") {
    try {
      return parseMoods(JSON.parse(raw));
    } catch {
      return emptyYear();
    }
  }
  if (!Array.isArray(raw) || raw.length !== YEAR_DAYS) return emptyYear();
  if (!raw.every(isMood)) return emptyYear();
  return raw;
}

/** Clamp to a full year before upsert. */
export function moodsPayload(moods: Mood[]): Mood[] {
  if (moods.length === YEAR_DAYS) return moods;
  return emptyYear().map((_, i) => moods[i] ?? null);
}
