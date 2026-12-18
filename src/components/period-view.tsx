"use client";

import type { ReactNode } from "react";
import { GRID_COLS, type Labels } from "@/lib/export-image";
import {
  WEEKDAYS,
  YEAR_DAYS,
  monthCells,
  monthRows,
  weekCells,
  type Mood,
  type View,
} from "@/lib/mood";

type Props = {
  view: View;
  year: number;
  anchor: number;
  moods: Mood[];
  labels: Labels;
  /** Renders the tappable dot for a day; `marks` are extra decorations drawn inside it. */
  renderDot: (index: number, marks?: ReactNode) => ReactNode;
};

/** The dots for the current period. Selection, colours and tapping live in the parent. */
export function PeriodView({ view, year, anchor, moods, labels, renderDot }: Props) {
  if (view === "year") return <YearDots {...{ year, moods, labels, renderDot }} />;
  if (view === "day") return <DayDot {...{ year, anchor, moods, labels, renderDot }} />;

  const cells =
    view === "month" ? monthCells(year, new Date(year, 0, anchor + 1).getMonth()) : weekCells(year, anchor);
  return (
    <div
      className={`grid ${view === "week" ? "gap-x-2" : "gap-x-2.5"} gap-y-2`}
      style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}
      role="group"
      aria-label={view === "month" ? "Month" : "Week"}
    >
      {labels.weekdays &&
        WEEKDAYS.map((d) => (
          <span key={d} className="text-center text-[11px] text-muted-foreground" aria-hidden>
            {d}
          </span>
        ))}
      {cells.map((i, k) =>
        i === null ? (
          <span key={`blank-${k}`} aria-hidden />
        ) : (
          <div key={i} className="flex flex-col items-center gap-1">
            {renderDot(i)}
            <DayText year={year} index={i} mood={moods[i]} labels={labels} small={view === "month"} />
          </div>
        ),
      )}
    </div>
  );
}

function YearDots({ year, labels, renderDot }: Pick<Props, "year" | "moods" | "labels" | "renderDot">) {
  const starts = labels.months ? new Map(monthRows(year).map((r) => [r.start, r.label])) : null;
  return (
    <div
      className={`grid gap-x-1.5 ${starts ? "gap-y-4 pt-3.5" : "gap-y-1.5"}`}
      style={{ gridTemplateColumns: `repeat(${GRID_COLS}, minmax(0, 1fr))` }}
      role="group"
      aria-label={`${year} mood grid`}
    >
      {Array.from({ length: YEAR_DAYS }, (_, i) =>
        renderDot(
          i,
          starts?.has(i) && (
            <>
              <span
                className="pointer-events-none absolute -top-3.5 left-0 text-[9px] leading-none text-muted-foreground/70"
                aria-hidden
              >
                {starts.get(i)}
              </span>
              {i > 0 && (
                <span
                  className="pointer-events-none absolute -left-1 -top-[20%] h-[140%] w-px rotate-[20deg] bg-muted-foreground/40"
                  aria-hidden
                />
              )}
            </>
          ),
        ),
      )}
    </div>
  );
}

function DayDot({ year, anchor, moods, labels, renderDot }: Omit<Props, "view">) {
  return (
    <div className="flex flex-col items-center gap-3 py-4" role="group" aria-label="Day">
      <div className="w-40">{renderDot(anchor)}</div>
      <DayText year={year} index={anchor} mood={moods[anchor]} labels={labels} />
    </div>
  );
}

function DayText({
  year,
  index,
  mood,
  labels,
  small,
}: {
  year: number;
  index: number;
  mood: Mood;
  labels: Labels;
  small?: boolean;
}) {
  if (!labels.dates && !labels.hex) return null;
  return (
    <span
      className={`flex flex-col items-center leading-tight text-muted-foreground ${small ? "text-[10px]" : "text-xs"}`}
      aria-hidden
    >
      {labels.dates && <span>{new Date(year, 0, index + 1).getDate()}</span>}
      {labels.hex && mood && (
        <span className={`font-mono uppercase ${small ? "text-[8px]" : ""}`}>{mood}</span>
      )}
    </span>
  );
}
