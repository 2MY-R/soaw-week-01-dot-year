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

export type View = "year" | "month" | "week" | "day";
export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const dateOf = (year: number, index: number) => new Date(year, 0, index + 1);
const inYear = (i: number) => i >= 0 && i < YEAR_DAYS;

/** 0 = Monday … 6 = Sunday. */
export function weekdayOf(year: number, index: number): number {
  return (dateOf(year, index).getDay() + 6) % 7;
}

/** Calendar cells for a month, Monday-first; null pads the first and last week. */
export function monthCells(year: number, month: number): (number | null)[] {
  const { start, end } = monthRows(year)[month];
  const cells: (number | null)[] = Array(weekdayOf(year, start)).fill(null);
  for (let i = start; i < end; i++) cells.push(i);
  while (cells.length % 7) cells.push(null);
  return cells;
}

/** Mon..Sun around `index`; days outside this year are null. */
export function weekCells(year: number, index: number): (number | null)[] {
  const monday = index - weekdayOf(year, index);
  return Array.from({ length: 7 }, (_, d) => (inYear(monday + d) ? monday + d : null));
}

/** Next/previous period's anchor day, or null at the year's edge. */
export function shiftAnchor(view: View, year: number, index: number, dir: 1 | -1): number | null {
  if (view === "month") {
    const month = dateOf(year, index).getMonth() + dir;
    if (month < 0 || month > 11) return null;
    return monthRows(year)[month].start;
  }
  const next = index + dir * (view === "week" ? 7 : view === "day" ? 1 : 0);
  return view !== "year" && inYear(next) ? next : null;
}

export function periodTitle(view: View, year: number, index: number): string {
  const d = dateOf(year, index);
  const long = (x: Date) =>
    `${x.getDate()} ${x.toLocaleDateString("en-GB", { month: "short" })} ${x.getFullYear()}`;
  if (view === "year") return String(year);
  if (view === "month") return d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  if (view === "week") return `Week of ${long(new Date(year, 0, index + 1 - weekdayOf(year, index)))}`;
  return `${WEEKDAYS[weekdayOf(year, index)]} ${long(d)}`;
}

export function yearStats(
  moods: Mood[],
  year: number,
  now: Date,
): { filled: number; percentFilled: number; percentRemaining: number } {
  const filled = moods.filter(Boolean).length;
  const current = now.getFullYear();
  const passed = year < current ? YEAR_DAYS : year > current ? 0 : todayIndex(year, now) + 1;
  return {
    filled,
    // Share of the days so far (today included) that have a colour.
    percentFilled: passed ? Math.round((filled / passed) * 100) : 0,
    percentRemaining: Math.round(((YEAR_DAYS - passed) / YEAR_DAYS) * 100),
  };
}

export type Marks = "none" | "months" | "quarters" | "halves" | "weeks" | "days";

function isoWeek(year: number, index: number): number {
  // ISO weeks belong to the year of their Thursday.
  const thursday = new Date(year, 0, index + 1 + 3 - weekdayOf(year, index));
  const jan1 = new Date(thursday.getFullYear(), 0, 1);
  return Math.floor(Math.round((thursday.getTime() - jan1.getTime()) / 86_400_000) / 7) + 1;
}

/** Day index -> short text drawn inside that dot in the year view. */
export function yearMarks(kind: Marks, year: number): Map<number, string> {
  const rows = monthRows(year);
  if (kind === "months") return new Map(rows.map((r) => [r.start, r.label[0]]));
  if (kind === "quarters") return new Map([0, 3, 6, 9].map((m, q) => [rows[m].start, `Q${q + 1}`]));
  if (kind === "halves") return new Map([[rows[0].start, "H1"], [rows[6].start, "H2"]]);
  const marks = new Map<number, string>();
  for (let i = 0; i < YEAR_DAYS; i++) {
    if (kind === "days") marks.set(i, String(i + 1));
    else if (kind === "weeks" && (i === 0 || weekdayOf(year, i) === 0)) marks.set(i, String(isoWeek(year, i)));
  }
  return marks;
}

/** Black or white, whichever reads better on top of `hex`. */
export function inkOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const brightness = ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000;
  return brightness >= 150 ? "#000000" : "#ffffff";
}

/** Distinct colours, most recently dated first. */
export function recentColours(moods: Mood[], limit: number): string[] {
  const out: string[] = [];
  for (let i = moods.length - 1; i >= 0 && out.length < limit; i--) {
    const m = moods[i];
    if (m && !out.includes(m)) out.push(m);
  }
  return out;
}

/** Index ranges [start, end) per month, clamped to the 365-dot year. */
export function monthRows(year: number): MonthRow[] {
  return Array.from({ length: 12 }, (_, m) => {
    const start = todayIndex(year, new Date(year, m, 1));
    const end = Math.min(todayIndex(year, new Date(year, m + 1, 0)) + 1, YEAR_DAYS);
    const label = new Date(year, m, 1).toLocaleDateString("en-GB", { month: "short" });
    return { label, start, end };
  });
}

export const WHEEL_SAT = 0.85;
export const WHEEL_LIGHT = 0.48;
/** Donut hole as a fraction of the wheel radius; the swatch fills exactly this. */
export const WHEEL_INNER = 0.6;

/** Angle of a point around the wheel centre: 0 at the top, clockwise, 0–359.x. */
export function hueFromPoint(dx: number, dy: number): number {
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
  return ((deg % 360) + 360) % 360;
}

export function colourFromHue(hue: number): string {
  return hslToHex(hue, WHEEL_SAT, WHEEL_LIGHT);
}

export function hueOf(hex: string): number | null {
  return hexToHsl(hex)?.h ?? null;
}

export type Hsv = { h: number; s: number; v: number };

/** s, v in 0–1. s: white → vivid, v: black → bright. */
export function hsvToHex(h: number, s: number, v: number): string {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    const c = v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
    return Math.round(c * 255).toString(16).padStart(2, "0");
  };
  return `#${f(5)}${f(3)}${f(1)}`;
}

export function hexToHsv(hex: string): Hsv | null {
  const hsl = hexToHsl(hex);
  if (!hsl) return null;
  const v = hsl.l + hsl.s * Math.min(hsl.l, 1 - hsl.l);
  return { h: hsl.h, s: v === 0 ? 0 : 2 * (1 - hsl.l / v), v };
}

/** Default tint/shade for a fresh pick: matches the ring's vivid colour. */
export const DEFAULT_SV = hexToHsv(colourFromHue(0)) as Hsv;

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
