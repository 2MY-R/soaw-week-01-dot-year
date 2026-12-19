"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ColorWheel } from "@/components/color-wheel";
import { PeriodView } from "@/components/period-view";
import { SignIn } from "@/components/sign-in";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  FORMAT_OPTIONS,
  GRID_COLS,
  exportImage,
  type Format,
  type Labels,
} from "@/lib/export-image";
import {
  YEAR_DAYS,
  dayLabel,
  dayParts,
  isFutureDay,
  periodTitle,
  recentColours,
  shiftAnchor,
  todayIndex,
  yearStats,
  yearsSince,
  type Marks,
  type Mood,
  type View,
} from "@/lib/mood";
import { DEV_USER, clearLocalMoods, fetchLocalMoods, saveLocalMoods } from "@/lib/dev-store";
import { createClient } from "@/lib/supabase/client";
import { deleteAllMoods, fetchYearMoods, upsertYearMoods } from "@/lib/year-moods";

type SaveStatus = "idle" | "saving" | "saved" | "error";

function supabaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

const VIEWS: View[] = ["year", "month", "week", "day"];
const DEFAULT_LABELS: Labels = {
  marks: "none",
  dates: true,
  weekdays: true,
  hex: false,
};
type Toggle = "dates" | "weekdays" | "hex";
/** Which label toggles make sense in each view (the year view picks one mark kind instead). */
const VIEW_LABELS: Record<View, Toggle[]> = {
  year: [],
  month: ["weekdays", "dates", "hex"],
  week: ["weekdays", "dates", "hex"],
  day: ["dates", "hex"],
};
const LABEL_TEXT: Record<Toggle, string> = {
  weekdays: "Weekdays",
  dates: "Dates",
  hex: "Hex codes",
};
const MARK_TEXT: Record<Marks, string> = {
  none: "Off",
  months: "Months",
  quarters: "Quarters",
  halves: "Halves",
  weeks: "Week #s",
  days: "Day #s",
};

function readView(): View {
  const v = localStorage.getItem("view");
  return VIEWS.includes(v as View) ? (v as View) : "year";
}

function readLabels(): Labels {
  try {
    const saved = JSON.parse(localStorage.getItem("labels") ?? "{}");
    const marks = saved.marks in MARK_TEXT ? saved.marks : saved.months ? "months" : "none";
    return { ...DEFAULT_LABELS, ...saved, marks };
  } catch {
    return DEFAULT_LABELS;
  }
}

function readFormat(): Format {
  const f = localStorage.getItem("format");
  return FORMAT_OPTIONS.some((o) => o.value === f) ? (f as Format) : "story";
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      size="xs"
      variant={active ? "default" : "ghost"}
      aria-pressed={active}
      onClick={onClick}
      className="rounded-full border border-border/70 px-2.5"
    >
      {children}
    </Button>
  );
}

export function SkeletonGrid() {
  return (
    <div
      className="grid animate-pulse gap-1.5"
      style={{ gridTemplateColumns: `repeat(${GRID_COLS}, minmax(0, 1fr))` }}
      aria-hidden
    >
      {Array.from({ length: YEAR_DAYS }, (_, i) => (
        <span key={i} className="aspect-square rounded-full bg-dot-empty" />
      ))}
    </div>
  );
}

export function DotYear() {
  const searchParams = useSearchParams();
  const authError = searchParams.get("auth") === "error";
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    if (!supabaseConfigured()) return;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (!supabaseConfigured()) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-2 px-4 py-6">
        <p className="font-heading text-3xl font-semibold tracking-tight">Dot Year</p>
        <p className="text-sm text-muted-foreground">
          Add <code className="text-foreground">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code className="text-foreground">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
          <code className="text-foreground">.env.local</code>, then run the SQL migrations (see
          README).
        </p>
      </div>
    );
  }

  if (user === undefined) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-6">
        <p className="font-heading text-3xl font-semibold tracking-tight">Dot Year</p>
        <SkeletonGrid />
      </div>
    );
  }

  if (!user) {
    return <SignIn authError={authError} onDevSignIn={() => setUser(DEV_USER)} />;
  }

  async function signOut() {
    if (user === DEV_USER) setUser(null);
    else await createClient().auth.signOut();
  }

  return <DotYearGrid user={user} onSignOut={signOut} />;
}

function DotYearGrid({ user, onSignOut }: { user: User; onSignOut: () => Promise<void> }) {
  const local = user === DEV_USER;
  const now = new Date();
  const years = yearsSince(user.created_at, now);
  const [year, setYear] = useState(years[0]);
  const [loaded, setLoaded] = useState<{ year: number; moods: Mood[] } | null>(null);
  const [loadFailedYear, setLoadFailedYear] = useState<number | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [selected, setSelected] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Mood>(null);
  const [view, setView] = useState<View>(readView);
  const [labels, setLabels] = useState<Labels>(readLabels);
  const [format, setFormat] = useState<Format>(readFormat);
  const [wheelKey, setWheelKey] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  // Serialise upserts so a slow older save can't land after a newer one.
  const saveChain = useRef<Promise<void>>(Promise.resolve());

  // Only the fetched year's moods are ever shown or saved, so switching years can't cross-write.
  const moods = loaded?.year === year ? loaded.moods : null;
  const today = todayIndex(year, now);
  const parts = selected !== null ? dayParts(year, selected) : null;
  // The panel shows the selected day, else today (when viewing the current year).
  const panelDay = selected ?? (today >= 0 ? today : null);
  const panelParts = panelDay !== null ? dayParts(year, panelDay) : null;
  const panelMood = panelDay !== null && moods ? moods[panelDay] : null;
  const colourToday = panelDay === today && moods !== null && !panelMood;
  // Month/Week/Day follow the selected day, else today, else 1 Jan.
  const anchor = selected ?? (today >= 0 ? today : 0);
  const stats = moods ? yearStats(moods, year, now) : null;
  const recent = moods ? recentColours(moods, 6) : [];

  useEffect(() => {
    let cancelled = false;
    (local ? fetchLocalMoods(year) : fetchYearMoods(createClient(), year))
      .then((m) => {
        if (!cancelled) setLoaded({ year, moods: m });
      })
      .catch(() => {
        if (!cancelled) setLoadFailedYear(year);
      });
    return () => {
      cancelled = true;
    };
  }, [year, user.id, local, reloadKey]);

  useEffect(() => {
    if (!editing) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setEditing(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editing]);

  function changeYear(next: number) {
    setYear(next);
    setSelected(null);
    setEditing(false);
    setStatus("idle");
    setLoadFailedYear(null);
  }

  function changeView(next: View) {
    localStorage.setItem("view", next);
    setView(next);
  }

  function changeLabels(patch: Partial<Labels>) {
    const next = { ...labels, ...patch };
    localStorage.setItem("labels", JSON.stringify(next));
    setLabels(next);
  }

  function changeFormat(next: Format) {
    localStorage.setItem("format", next);
    setFormat(next);
  }

  function step(dir: 1 | -1) {
    const next = shiftAnchor(view, year, anchor, dir);
    if (next !== null) setSelected(next);
  }

  function tapDot(index: number) {
    if (selected === index) openWheel(index);
    else setSelected(index);
  }

  function openWheel(index: number) {
    const current = moods?.[index] ?? null;
    setSelected(index);
    setDraft(current);
    setEditing(true);
  }

  function saveDay() {
    if (selected === null || !moods) return;
    const next = moods.slice();
    next[selected] = draft;
    setLoaded({ year, moods: next });
    setEditing(false);
    persist(next);
  }

  function persist(next: Mood[]) {
    setStatus("saving");
    const run = saveChain.current.then(() =>
      local ? saveLocalMoods(year, next) : upsertYearMoods(createClient(), user.id, year, next),
    );
    saveChain.current = run.catch(() => {});
    run.then(
      () => setStatus("saved"),
      () => setStatus("error"),
    );
  }

  async function deleteData() {
    setDeleteError(null);
    try {
      if (local) await clearLocalMoods();
      else await deleteAllMoods(createClient(), user.id);
      await onSignOut();
    } catch {
      setDeleteError("Could not delete your data. Try again.");
    }
  }

  function dot(i: number, marks?: ReactNode) {
    const mood = moods?.[i] ?? null;
    const future = isFutureDay(year, i, now);
    const isSelected = selected === i;
    // Past: filled, borderless. Future: hollow ring. Today: soft glow.
    const style: CSSProperties = future
      ? { backgroundColor: "transparent", borderColor: "var(--dot-border)" }
      : {
          backgroundColor: mood ?? "var(--dot-empty)",
          borderColor: "transparent",
        };
    const shadows: string[] = [];
    if (isSelected) shadows.push("0 0 0 2px var(--page)", "0 0 0 3.5px var(--foreground)");
    if (i === today) {
      // Thin soft halo just outside the edge; neutral so it reads on any mood colour.
      const halo = "var(--foreground)";
      shadows.push(
        `0 0 0 1px color-mix(in oklch, ${halo} 12%, transparent)`,
        `0 0 8px 1px color-mix(in oklch, ${halo} 12%, transparent)`,
      );
    }
    if (shadows.length) style.boxShadow = shadows.join(", ");
    return (
      <button
        key={i}
        type="button"
        aria-label={`${dayLabel(year, i)}${i === today ? " (today)" : ""}${mood ? ", coloured" : ""}`}
        aria-pressed={isSelected}
        disabled={future}
        onClick={() => tapDot(i)}
        className="relative aspect-square w-full rounded-full border transition-transform active:scale-90"
        style={style}
      >
        {marks}
      </button>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-6">
      <header className="flex items-center justify-between gap-2">
        <p className="font-heading text-3xl font-semibold tracking-tight">Dot Year</p>
        <div className="flex flex-wrap items-center justify-end gap-1">
          <div className="flex items-center gap-1" role="group" aria-label="Year">
            {years.slice(0, 2).map((y) => (
              <Chip key={y} active={year === y} onClick={() => changeYear(y)}>
                {y}
              </Chip>
            ))}
            {years.length > 2 && (
              <select
                aria-label="Older year"
                value={years.indexOf(year) >= 2 ? year : ""}
                onChange={(e) => changeYear(Number(e.target.value))}
                className="h-6 rounded-full border border-border/70 bg-background px-2 text-xs"
              >
                <option value="" disabled>
                  Older
                </option>
                {years.slice(2).map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            )}
          </div>
          <ThemeToggle />
          <Button type="button" variant="ghost" size="sm" onClick={onSignOut}>
            Sign out
          </Button>
        </div>
      </header>

      {stats && (
        <p className="-mt-2 text-sm text-muted-foreground">
          <span className="text-foreground tabular-nums">{stats.filled}</span>{" "}
          {stats.filled === 1 ? "day" : "days"} filled ·{" "}
          <span className="text-foreground tabular-nums">{stats.percentFilled}%</span> filled ·{" "}
          <span className="text-foreground tabular-nums">{stats.percentRemaining}%</span> remaining
        </p>
      )}

      {/* Fixed-height slot so selecting a day never pushes the grid under your finger. */}
      <div className="flex h-14 items-center gap-3">
        {panelParts ? (
          <>
            <p
              className="w-16 font-heading text-4xl font-semibold tracking-tight tabular-nums"
              style={{ color: panelMood ?? undefined }}
            >
              {panelParts.day}
            </p>
            <div className="flex min-w-0 flex-1 flex-col text-sm text-muted-foreground">
              <span className="text-foreground">
                {panelDay === today ? `Today, ${panelParts.date}` : panelParts.date}
              </span>
              <span className="flex items-center gap-1.5">
                <span
                  className="inline-block size-2.5 rounded-full border"
                  style={{
                    backgroundColor: panelMood ?? "var(--dot-empty)",
                    borderColor: panelMood ? "transparent" : "var(--dot-border)",
                  }}
                  aria-hidden
                />
                <span className={panelMood ? "font-mono text-xs uppercase" : "text-xs"}>
                  {panelMood ?? "No colour"}
                </span>
              </span>
            </div>
            <Button
              type="button"
              variant={colourToday ? "default" : "outline"}
              size="sm"
              disabled={!moods}
              onClick={() => openWheel(panelDay!)}
            >
              {colourToday ? "Colour today" : "Colour this day"}
            </Button>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Tap a day to see it.</p>
        )}
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex rounded-lg border border-border p-0.5" role="group" aria-label="View">
          {VIEWS.map((v) => (
            <Button
              key={v}
              type="button"
              size="xs"
              variant={view === v ? "secondary" : "ghost"}
              aria-pressed={view === v}
              onClick={() => changeView(v)}
              className="capitalize"
            >
              {v}
            </Button>
          ))}
        </div>
        {status === "error" && (
          <p className="flex items-center gap-1 text-xs text-destructive" role="status">
            Could not save.
            <Button
              type="button"
              variant="link"
              size="xs"
              className="h-auto p-0 text-destructive"
              onClick={() => moods && persist(moods)}
            >
              Retry
            </Button>
          </p>
        )}
      </div>

      {view !== "year" && (
        <div className="flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={`Previous ${view}`}
            disabled={shiftAnchor(view, year, anchor, -1) === null}
            onClick={() => step(-1)}
          >
            ‹
          </Button>
          <p className="font-heading text-lg font-semibold">{periodTitle(view, year, anchor)}</p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={`Next ${view}`}
            disabled={shiftAnchor(view, year, anchor, 1) === null}
            onClick={() => step(1)}
          >
            ›
          </Button>
        </div>
      )}

      {loadFailedYear === year ? (
        <p className="flex items-center gap-2 text-sm text-destructive">
          Could not load {year}.
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setLoadFailedYear(null);
              setReloadKey((k) => k + 1);
            }}
          >
            Retry
          </Button>
        </p>
      ) : !moods ? (
        <SkeletonGrid />
      ) : (
        <PeriodView
          view={view}
          year={year}
          anchor={anchor}
          moods={moods}
          labels={labels}
          renderDot={dot}
        />
      )}

      <details className="group rounded-2xl border border-border/70">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium">
          Labels &amp; export
          <span
            className="text-muted-foreground transition-transform group-open:rotate-90"
            aria-hidden
          >
            ›
          </span>
        </summary>
        <div className="flex flex-col gap-3 px-4 pb-4">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Labels">
            {view === "year"
              ? (Object.keys(MARK_TEXT) as Marks[]).map((m) => (
                  <Chip key={m} active={labels.marks === m} onClick={() => changeLabels({ marks: m })}>
                    {MARK_TEXT[m]}
                  </Chip>
                ))
              : VIEW_LABELS[view].map((key) => (
                  <Chip
                    key={key}
                    active={labels[key]}
                    onClick={() => changeLabels({ [key]: !labels[key] })}
                  >
                    {LABEL_TEXT[key]}
                  </Chip>
                ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Saves {view === "year" ? `the whole of ${year}` : periodTitle(view, year, anchor)} as
            shown.
          </p>
          <div className="flex gap-2">
            <select
              aria-label="Export format"
              value={format}
              onChange={(e) => changeFormat(e.target.value as Format)}
              className="h-9 flex-1 rounded-lg border border-border bg-background px-2 text-sm"
            >
              {FORMAT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <Button
              type="button"
              size="lg"
              className="flex-1"
              disabled={!moods}
              onClick={() => moods && exportImage({ moods, year, view, anchor, labels, format })}
            >
              {format === "a4" || format === "letter" ? "Print / PDF" : "Save image"}
            </Button>
          </div>
        </div>
      </details>

      <footer className="mt-4 flex flex-col items-center gap-2 text-center text-xs text-muted-foreground">
        <p>Private: only you see your year.</p>
        {confirmDelete ? (
          <div className="flex flex-col items-center gap-2">
            <p>Delete every colour for every year? This cannot be undone.</p>
            <div className="flex gap-2">
              <Button type="button" variant="destructive" size="sm" onClick={deleteData}>
                Delete everything
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <Button type="button" variant="link" size="xs" onClick={() => setConfirmDelete(true)}>
            Delete my data
          </Button>
        )}
        {deleteError ? <p className="text-destructive">{deleteError}</p> : null}
      </footer>

      {editing && selected !== null && parts && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setEditing(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Colour for ${parts.date}`}
            className="flex w-full max-w-xs flex-col items-center gap-4 rounded-2xl bg-card p-5 text-card-foreground shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex w-full items-center justify-between">
              <div>
                <p className="font-heading text-3xl font-semibold">{parts.day}</p>
                <p className="text-sm text-muted-foreground">{parts.date}</p>
              </div>
              <span
                className="size-12 rounded-full border"
                style={{
                  backgroundColor: draft ?? "var(--dot-empty)",
                  borderColor: draft ? "transparent" : "var(--dot-border)",
                }}
                aria-label={draft ? `Selected colour ${draft}` : "No colour"}
                role="img"
              />
            </div>

            <ColorWheel key={wheelKey} value={draft} onPick={setDraft} />

            {recent.length > 0 && (
              <div className="flex w-full flex-col gap-1.5">
                <p className="text-[11px] text-muted-foreground">Recent</p>
                <div className="flex flex-wrap gap-2">
                  {recent.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Use ${c}`}
                      aria-pressed={draft === c}
                      onClick={() => {
                        setDraft(c);
                        setWheelKey((k) => k + 1);
                      }}
                      className="size-7 rounded-full ring-offset-2 ring-offset-card aria-pressed:ring-2 aria-pressed:ring-foreground"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="flex w-full flex-col gap-2">
              <Button type="button" size="lg" className="w-full" onClick={saveDay}>
                Save
              </Button>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setDraft(null)}
                >
                  Clear
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="flex-1"
                  onClick={() => setEditing(false)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
