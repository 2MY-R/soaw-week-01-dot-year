import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { colourFromHue, dayParts, hueFromPoint, hueOf } from "./mood.ts";

describe("dayParts", () => {
  it("maps day index to day number and calendar date", () => {
    assert.deepEqual(dayParts(2026, 0), { day: 1, date: "1 Jan" });
    assert.deepEqual(dayParts(2026, 364), { day: 365, date: "31 Dec" });
  });
});

describe("hueFromPoint", () => {
  it("is 0 at the top and grows clockwise, ignoring distance", () => {
    assert.equal(hueFromPoint(0, -30), 0);
    assert.equal(hueFromPoint(5, 0), 90);
    assert.equal(hueFromPoint(0, 80), 180);
    assert.equal(hueFromPoint(-1, 0), 270);
  });
});

describe("colourFromHue / hueOf", () => {
  it("makes a red-dominant hex at hue 0", () => {
    const n = parseInt(colourFromHue(0).slice(1), 16);
    assert.ok(((n >> 16) & 255) > ((n >> 8) & 255));
  });

  it("round-trips a wheel colour back to its hue", () => {
    for (const h of [0, 60, 135, 250, 330]) {
      const back = hueOf(colourFromHue(h));
      assert.ok(back !== null && Math.abs(back - h) < 1.5, `hue ${h} -> ${back}`);
    }
    assert.equal(hueOf("not-a-colour"), null);
  });
});
