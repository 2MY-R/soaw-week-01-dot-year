import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  monthCells,
  periodTitle,
  recentColours,
  shiftAnchor,
  weekCells,
  yearStats,
  emptyYear,
  inkOn,
  yearMarks,
} from "./mood.ts";

describe("yearMarks", () => {
  it("labels the first day of each month, quarter or half", () => {
    const months = yearMarks("months", 2026);
    assert.equal(months.size, 12);
    assert.equal(months.get(0), "J");
    assert.equal(months.get(31), "F");
    assert.deepEqual([...yearMarks("quarters", 2026)], [[0, "Q1"], [90, "Q2"], [181, "Q3"], [273, "Q4"]]);
    assert.deepEqual([...yearMarks("halves", 2026)], [[0, "H1"], [181, "H2"]]);
    assert.equal(yearMarks("none", 2026).size, 0);
  });

  it("puts ISO week numbers on Mondays (and on 1 Jan)", () => {
    const weeks = yearMarks("weeks", 2026); // 1 Jan 2026 is a Thursday, in week 1
    assert.equal(weeks.get(0), "1");
    assert.equal(weeks.get(4), "2"); // Mon 5 Jan
    assert.equal(weeks.get(1), undefined);
    assert.equal(yearMarks("weeks", 2027).get(0), "53"); // Fri 1 Jan 2027 is week 53 of 2026
  });

  it("numbers every day", () => {
    const days = yearMarks("days", 2026);
    assert.equal(days.size, 365);
    assert.equal(days.get(364), "365");
  });
});

describe("inkOn", () => {
  it("picks dark ink on light colours and light ink on dark ones", () => {
    assert.equal(inkOn("#ffff00"), "#000000");
    assert.equal(inkOn("#ffffff"), "#000000");
    assert.equal(inkOn("#1a1aff"), "#ffffff");
    assert.equal(inkOn("#000000"), "#ffffff");
  });
});

// 2026: 1 Jan is a Thursday, 1 Feb is a Sunday.
describe("monthCells", () => {
  it("pads the first week so days sit under Mon..Sun", () => {
    const jan = monthCells(2026, 0);
    assert.deepEqual(jan.slice(0, 4), [null, null, null, 0]);
    assert.equal(jan.filter((c) => c !== null).length, 31);
    assert.equal(jan.length % 7, 0);
    const feb = monthCells(2026, 1);
    assert.equal(feb.indexOf(31), 6);
  });
});

describe("weekCells", () => {
  it("is Mon..Sun around the day, null outside the year", () => {
    assert.deepEqual(weekCells(2026, 0), [null, null, null, 0, 1, 2, 3]);
    assert.deepEqual(weekCells(2026, 351), [347, 348, 349, 350, 351, 352, 353]);
    assert.deepEqual(weekCells(2026, 364), [361, 362, 363, 364, null, null, null]);
  });
});

describe("shiftAnchor", () => {
  it("moves by a month, week or day, and stops at the year's edges", () => {
    assert.equal(shiftAnchor("month", 2026, 40, 1), 59); // mid Feb -> 1 Mar
    assert.equal(shiftAnchor("month", 2026, 40, -1), 0); // -> 1 Jan
    assert.equal(shiftAnchor("month", 2026, 10, -1), null);
    assert.equal(shiftAnchor("week", 2026, 10, 1), 17);
    assert.equal(shiftAnchor("week", 2026, 2, -1), null);
    assert.equal(shiftAnchor("day", 2026, 364, 1), null);
  });
});

describe("periodTitle", () => {
  it("names the period for each view", () => {
    assert.equal(periodTitle("year", 2026, 70), "2026");
    assert.equal(periodTitle("month", 2026, 70), "March 2026");
    assert.equal(periodTitle("week", 2026, 0), "Week of 29 Dec 2025");
    assert.equal(periodTitle("day", 2026, 351), "Fri 18 Dec 2026");
  });
});

describe("yearStats", () => {
  it("counts filled days, % of days so far filled and % of the year remaining", () => {
    const moods = emptyYear();
    for (let i = 0; i < 88; i++) moods[i] = "#ff0000";
    const now = new Date(2026, 11, 18); // day 352 of 365
    assert.deepEqual(yearStats(moods, 2026, now), { filled: 88, percentFilled: 25, percentRemaining: 4 });
    assert.deepEqual(yearStats(moods, 2025, now), { filled: 88, percentFilled: 24, percentRemaining: 0 });
    assert.deepEqual(yearStats(emptyYear(), 2027, now), { filled: 0, percentFilled: 0, percentRemaining: 100 });
  });
});

describe("recentColours", () => {
  it("lists distinct colours, latest day first", () => {
    const moods = emptyYear();
    moods[1] = "#aaaaaa";
    moods[3] = "#bbbbbb";
    moods[7] = "#aaaaaa";
    assert.deepEqual(recentColours(moods, 5), ["#aaaaaa", "#bbbbbb"]);
    assert.deepEqual(recentColours(moods, 1), ["#aaaaaa"]);
  });
});
