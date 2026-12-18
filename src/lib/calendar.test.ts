import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isFutureDay, monthRows, todayIndex, yearsSince } from "./mood.ts";

describe("yearsSince", () => {
  it("lists sign-up year to now, newest first", () => {
    const now = new Date(2028, 2, 1);
    assert.deepEqual(yearsSince("2026-12-17T10:00:00Z", now), [2028, 2027, 2026]);
  });

  it("falls back to the current year when sign-up is missing or in the future", () => {
    const now = new Date(2026, 11, 18);
    assert.deepEqual(yearsSince(undefined, now), [2026]);
    assert.deepEqual(yearsSince("2030-01-01T00:00:00Z", now), [2026]);
  });
});

describe("todayIndex / isFutureDay", () => {
  const now = new Date(2026, 11, 18, 23, 30);

  it("is the day-of-year index for the current year, else -1", () => {
    assert.equal(todayIndex(2026, now), 351);
    assert.equal(todayIndex(2026, new Date(2026, 0, 1)), 0);
    assert.equal(todayIndex(2025, now), -1);
  });

  it("blocks only days after today", () => {
    assert.equal(isFutureDay(2026, 351, now), false);
    assert.equal(isFutureDay(2026, 352, now), true);
    assert.equal(isFutureDay(2025, 364, now), false);
    assert.equal(isFutureDay(2027, 0, now), true);
  });
});

describe("monthRows", () => {
  it("covers every day once, one row per month", () => {
    const rows = monthRows(2026);
    assert.equal(rows.length, 12);
    assert.deepEqual(rows[0], { label: "Jan", start: 0, end: 31 });
    assert.deepEqual(rows[1], { label: "Feb", start: 31, end: 59 });
    assert.equal(rows[11].end, 365);
  });
});
