"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { User } from "@supabase/supabase-js";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ColorWheel } from "@/components/color-wheel";
import { SignIn } from "@/components/sign-in";
import { ThemeToggle } from "@/components/theme-toggle";
import { GRID_COLS, exportPng, type View } from "@/lib/export-image";
import {
  YEAR_DAYS,
  dayLabel,
  dayParts,
  isFutureDay,
  monthRows,
  todayIndex,
  yearsSince,
  type Mood,
} from "@/lib/mood";
import {
  DEV_USER,
  clearLocalMoods,
  fetchLocalMoods,
  saveLocalMoods,
} from "@/lib/dev-store";
import { createClient } from "@/lib/supabase/client";
import { deleteAllMoods, fetchYearMoods, upsertYearMoods } from "@/lib/year-moods";

type SaveStatus = "idle" | "saving" | "saved" | "error";

const STATUS_TEXT: Record<SaveStatus, string> = {
  idle: "",
  saving: "Saving…",
  saved: "Saved",
  error: "Could not save. Check your connection.",
};

function supabaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

function readView(): View {
  return localStorage.getItem("view") === "months" ? "months" : "grid";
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
          <code className="text-foreground">.env.local</code>, then run the SQL migrations
          (see README).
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
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [selected, setSelected] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Mood>(null);
  const [view, setView] = useState<View>(readView);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  // Serialise upserts so a slow older save can't land after a newer one.
  const saveChain = useRef<Promise<void>>(Promise.resolve());

  // Only the fetched year's moods are ever shown or saved, so switching years can't cross-write.
  const moods = loaded?.year === year ? loaded.moods : null;
  const today = todayIndex(year, now);
  const parts = selected !== null ? dayParts(year, selected) : null;
  const selectedMood = selected !== null && moods ? moods[selected] : null;
  const monthStarts =
    view === "months" ? new Map(monthRows(year).map((r) => [r.start, r.label])) : null;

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
  }, [year, user.id, local]);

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

  function dot(i: number) {
    const mood = moods?.[i] ?? null;
    const future = isFutureDay(year, i, now);
    const isSelected = selected === i;
    // Past: filled, borderless. Future: hollow ring. Today: soft glow.
    const style: CSSProperties = future
      ? { backgroundColor: "transparent", borderColor: "var(--dot-border)" }
      : { backgroundColor: mood ?? "var(--dot-empty)", borderColor: "transparent" };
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
        className="relative aspect-square rounded-full border transition-transform active:scale-90"
        style={style}
      >
        {monthStarts?.has(i) && (
          <>
            <span
              className="pointer-events-none absolute -top-3.5 left-0 text-[9px] leading-none text-muted-foreground/70"
              aria-hidden
            >
              {monthStarts.get(i)}
            </span>
            {i > 0 && (
              <span
                className="pointer-events-none absolute -left-1 -top-[20%] h-[140%] w-px rotate-[20deg] bg-muted-foreground/40"
                aria-hidden
              />
            )}
          </>
        )}
      </button>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-6">
      <header className="flex items-center justify-between gap-2">
        <p className="font-heading text-3xl font-semibold tracking-tight">Dot Year</p>
        <div className="flex items-center gap-1">
          <select
            aria-label="Year"
            value={year}
            onChange={(e) => changeYear(Number(e.target.value))}
            className="h-7 rounded-md border border-border bg-background px-1.5 text-sm"
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <ThemeToggle />
          <Button type="button" variant="ghost" size="sm" onClick={onSignOut}>
            Sign out
          </Button>
        </div>
      </header>

      <div className="flex min-h-32 flex-col items-center justify-center gap-1.5 text-center">
        {parts ? (
          <>
            <p
              className="font-heading text-6xl font-semibold tracking-tight"
              style={{ color: selectedMood ?? undefined }}
            >
              {parts.day}
            </p>
            <p className="flex items-center gap-2 text-base text-muted-foreground">
              {parts.date}
              <span
                className="inline-block size-3 rounded-full border"
                style={{
                  backgroundColor: selectedMood ?? "var(--dot-empty)",
                  borderColor: selectedMood ? "transparent" : "var(--dot-border)",
                }}
                aria-hidden
              />
              <span className={selectedMood ? "font-mono text-sm uppercase" : "text-sm"}>
                {selectedMood ?? "No colour"}
              </span>
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!moods}
              onClick={() => openWheel(selected!)}
            >
              Colour this day
            </Button>
          </>
        ) : (
          <p className="max-w-64 text-sm text-muted-foreground">
            Tap a day to see it. Tap it again, or use Colour this day, to colour it.
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex rounded-lg border border-border p-0.5" role="group" aria-label="Layout">
          {(["grid", "months"] as const).map((v) => (
            <Button
              key={v}
              type="button"
              size="xs"
              variant={view === v ? "secondary" : "ghost"}
              aria-pressed={view === v}
              onClick={() => changeView(v)}
            >
              {v === "grid" ? "Grid" : "Months"}
            </Button>
          ))}
        </div>
        <p
          className={`text-xs ${status === "error" ? "text-destructive" : "text-muted-foreground"}`}
          role="status"
        >
          {STATUS_TEXT[status]}
        </p>
      </div>

      {loadFailedYear === year ? (
        <p className="text-sm text-destructive">Could not load {year}. Try refreshing.</p>
      ) : !moods ? (
        <SkeletonGrid />
      ) : (
        <div
          className={`grid gap-x-1.5 ${view === "months" ? "gap-y-4 pt-3.5" : "gap-y-1.5"}`}
          style={{ gridTemplateColumns: `repeat(${GRID_COLS}, minmax(0, 1fr))` }}
          role="group"
          aria-label={`${year} mood grid`}
        >
          {moods.map((_, i) => dot(i))}
        </div>
      )}

      <Button
        type="button"
        size="lg"
        className="w-full"
        disabled={!moods}
        onClick={() => moods && exportPng(moods, year, view)}
      >
        Save image
      </Button>

      <footer className="mt-4 flex flex-col items-center gap-2 text-center text-xs text-muted-foreground">
        <p>Private: only you see your year.</p>
        {confirmDelete ? (
          <div className="flex flex-col items-center gap-2">
            <p>Delete every colour for every year? This cannot be undone.</p>
            <div className="flex gap-2">
              <Button type="button" variant="destructive" size="sm" onClick={deleteData}>
                Delete everything
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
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

            <ColorWheel
              value={draft}
              onPick={setDraft}
            />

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
