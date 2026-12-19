"use client";

import type { ReactNode } from "react";
import { GRID_COLS, type Labels } from "@/lib/export-image";
import {
  WEEKDAYS,
  YEAR_DAYS,
  inkOn,
  monthCells,
  weekCells,
  yearMarks,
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

function YearDots({
  year,
  moods,
  labels,
  renderDot,
}: Pick<Props, "year" | "moods" | "labels" | "renderDot">) {
  const marks = yearMarks(labels.marks, year);
  return (
    <div
      className="grid gap-1.5"
      style={{ gridTemplateColumns: `repeat(${GRID_COLS}, minmax(0, 1fr))` }}
      role="group"
      aria-label={`${year} mood grid`}
    >
      {Array.from({ length: YEAR_DAYS }, (_, i) => {
        const mood = moods[i];
        const text = marks.get(i);
        return renderDot(
          i,
          text && (
            <span
              className={`pointer-events-none absolute inset-0 flex items-center justify-center leading-none font-semibold text-muted-foreground ${text.length > 2 ? "text-[7px]" : "text-[9px]"}`}
              style={mood ? { color: inkOn(mood) } : undefined}
              aria-hidden
            >
              {text}
            </span>
          ),
        );
      })}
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
