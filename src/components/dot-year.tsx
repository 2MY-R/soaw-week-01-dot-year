"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ColorWheel } from "@/components/color-wheel";
import { SignIn } from "@/components/sign-in";
import {
  YEAR_DAYS,
  dayLabel,
  dayParts,
  emptyYear,
  indicatorFromColour,
  type Mood,
} from "@/lib/mood";
import { createClient } from "@/lib/supabase/client";
import { fetchYearMoods, upsertYearMoods } from "@/lib/year-moods";

const COLS = 15;
const EMPTY = "#e7e5e4";

function downloadPng(moods: Mood[], year: number) {
  const dot = 14;
  const gap = 4;
  const pad = 24;
  const rows = Math.ceil(YEAR_DAYS / COLS);
  const width = pad * 2 + COLS * dot + (COLS - 1) * gap;
  const titleH = 36;
  const height = pad * 2 + titleH + rows * dot + (rows - 1) * gap;

  const canvas = document.createElement("canvas");
  canvas.width = width * 2;
  canvas.height = height * 2;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(2, 2);

  ctx.fillStyle = "#f4f6f8";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#1c1917";
  ctx.font = "600 18px system-ui, sans-serif";
  ctx.fillText(`Dot Year ${year}`, pad, pad + 18);

  const top = pad + titleH;
  for (let i = 0; i < YEAR_DAYS; i++) {
    const col = i % COLS;
    const row = Math.floor(i / COLS);
    const x = pad + col * (dot + gap) + dot / 2;
    const y = top + row * (dot + gap) + dot / 2;
    ctx.beginPath();
    ctx.arc(x, y, dot / 2, 0, Math.PI * 2);
    ctx.fillStyle = moods[i] ?? EMPTY;
    ctx.fill();
  }

  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dot-year-${year}.png`;
    a.click();
    URL.revokeObjectURL(url);
  }, "image/png");
}

type Indicator = { x: number; y: number };

function supabaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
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
        <p className="font-heading text-3xl font-semibold tracking-tight text-stone-900">
          Dot Year
        </p>
        <p className="text-sm text-stone-600">
          Add <code className="text-stone-800">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code className="text-stone-800">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
          <code className="text-stone-800">.env.local</code>, then run the SQL migration
          (see README).
        </p>
      </div>
    );
  }

  if (user === undefined) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-6 text-sm text-stone-400">
        Loading…
      </div>
    );
  }

  if (!user) {
    return <SignIn authError={authError} />;
  }

  return <DotYearGrid user={user} />;
}

function DotYearGrid({ user }: { user: User }) {
  // shortcut: year from render clock; Suspense parent opts out of static prerender
  const year = new Date().getFullYear();
  const [moods, setMoods] = useState<Mood[]>(emptyYear);
  const [hydrated, setHydrated] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Mood>(null);
  const [indicator, setIndicator] = useState<Indicator | null>(null);

  const parts = selected !== null ? dayParts(year, selected) : null;

  useEffect(() => {
    let cancelled = false;
    const supabase = createClient();
    fetchYearMoods(supabase, year)
      .then((loaded) => {
        if (!cancelled) {
          setMoods(loaded);
          setHydrated(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMoods(emptyYear());
          setHydrated(true);
          setSaveError("Could not load your year. Try refreshing.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [year, user.id]);

  useEffect(() => {
    if (!hydrated) return;
    const supabase = createClient();
    upsertYearMoods(supabase, user.id, year, moods).catch(() => {
      setSaveError("Could not save. Check your connection.");
    });
  }, [year, moods, hydrated, user.id]);

  useEffect(() => {
    if (!editing) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setEditing(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editing]);

  function select(index: number) {
    setSelected(index);
    setEditing(false);
  }

  function openWheel(index: number) {
    const current = moods[index] ?? null;
    setSelected(index);
    setDraft(current);
    setIndicator(current ? indicatorFromColour(current) : null);
    setEditing(true);
  }

  function saveDay() {
    if (selected === null) return;
    setSaveError(null);
    setMoods((prev) => {
      const next = prev.slice();
      next[selected] = draft;
      return next;
    });
    setEditing(false);
  }

  function clearDraft() {
    setDraft(null);
    setIndicator(null);
  }

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-6">
      <header className="flex flex-col gap-1">
        <div className="flex items-start justify-between gap-3">
          <p className="font-heading text-3xl font-semibold tracking-tight text-stone-900">
            Dot Year
          </p>
          <Button type="button" variant="ghost" size="sm" onClick={signOut}>
            Sign out
          </Button>
        </div>
        <p className="text-sm text-stone-500">
          Tap a day. Double-tap to colour it.
        </p>
        {saveError ? <p className="text-sm text-red-700">{saveError}</p> : null}
      </header>

      <div className="flex min-h-28 flex-col items-center justify-center gap-1 text-center">
        {parts ? (
          <>
            <p
              className="font-heading text-6xl font-semibold tracking-tight text-stone-900"
              style={{
                color:
                  selected !== null && moods[selected]
                    ? moods[selected]!
                    : undefined,
              }}
            >
              {parts.day}
            </p>
            <p className="text-base text-stone-500">{parts.date}</p>
          </>
        ) : (
          <p className="text-sm text-stone-400">Select a day</p>
        )}
      </div>

      <div
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
        role="group"
        aria-label={`${year} mood grid`}
      >
        {moods.map((mood, i) => {
          const label = dayLabel(year, i);
          const isSelected = selected === i;
          return (
            <button
              key={i}
              type="button"
              aria-label={label}
              aria-pressed={isSelected}
              onClick={() => select(i)}
              onDoubleClick={() => openWheel(i)}
              className="aspect-square rounded-full border transition-transform active:scale-90"
              style={{
                backgroundColor: mood ?? EMPTY,
                borderColor: isSelected ? "#1c1917" : "#e7e5e4",
                boxShadow: isSelected ? "0 0 0 2px #1c1917" : undefined,
              }}
            />
          );
        })}
      </div>

      <Button
        type="button"
        size="lg"
        className="w-full"
        onClick={() => downloadPng(moods, year)}
      >
        Save image
      </Button>

      {editing && selected !== null && parts && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 p-4"
          onClick={() => setEditing(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Colour for ${parts.date}`}
            className="flex w-full max-w-xs flex-col items-center gap-4 rounded-2xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center">
              <p className="font-heading text-3xl font-semibold text-stone-900">
                {parts.day}
              </p>
              <p className="text-sm text-stone-500">{parts.date}</p>
            </div>

            <ColorWheel
              value={draft}
              indicator={indicator}
              onPick={(colour, ind) => {
                setDraft(colour);
                setIndicator(ind);
              }}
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
                  onClick={clearDraft}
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
