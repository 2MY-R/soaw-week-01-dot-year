import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { YEAR_DAYS, moodsPayload, parseMoods, type Mood } from "./mood.ts";

describe("parseMoods", () => {
  it("accepts a valid year array", () => {
    const moods: Mood[] = Array.from({ length: YEAR_DAYS }, () => null);
    moods[0] = "#e212ae";
    moods[100] = "#e1e212";

    const loaded = parseMoods(moods);
    assert.equal(loaded.length, YEAR_DAYS);
    assert.equal(loaded[0], "#e212ae");
    assert.equal(loaded[100], "#e1e212");
    assert.equal(loaded[1], null);
  });

  it("returns an empty year when data is missing or corrupt", () => {
    assert.equal(parseMoods(null)[0], null);
    assert.equal(parseMoods(null).length, YEAR_DAYS);
    assert.equal(parseMoods("{not-json").every((m) => m === null), true);
    assert.equal(parseMoods(["#ff0000"]).every((m) => m === null), true);
    assert.equal(parseMoods("not-an-array").every((m) => m === null), true);
  });
});

describe("moodsPayload", () => {
  it("pads a short array to a full year for upsert", () => {
    const payload = moodsPayload(["#e212ae"]);
    assert.equal(payload.length, YEAR_DAYS);
    assert.equal(payload[0], "#e212ae");
    assert.equal(payload[1], null);
  });
});
