import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  dayParts,
  indicatorFromColour,
  pickFromWheelPoint,
  wheelGradientCss,
} from "./mood.ts";

describe("dayParts", () => {
  it("maps day index to day number and calendar date", () => {
    assert.deepEqual(dayParts(2026, 0), { day: 1, date: "1 Jan" });
    assert.deepEqual(dayParts(2026, 364), { day: 365, date: "31 Dec" });
  });
});

describe("pickFromWheelPoint", () => {
  it("ignores the centre and picks a hue on the ring", () => {
    assert.equal(pickFromWheelPoint(0, 0, 50), null);
    const top = pickFromWheelPoint(0, -30, 50);
    assert.ok(top && /^#[0-9a-f]{6}$/i.test(top.colour));
    // top of wheel (from -90deg) is hue 0 → red-dominant
    const n = parseInt(top.colour.slice(1), 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    assert.ok(r > g && r > b, `expected red-dominant, got ${top.colour}`);
  });

  it("puts the indicator on the click, matching the swatch hue at yellow", () => {
    // 60° clockwise from top ≈ yellow (hue 60)
    const theta = (-90 + 60) * (Math.PI / 180);
    const dx = Math.cos(theta) * 35;
    const dy = Math.sin(theta) * 35;
    const pick = pickFromWheelPoint(dx, dy, 50);
    assert.ok(pick);
    const n = parseInt(pick.colour.slice(1), 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    assert.ok(r > 100 && g > 100 && b < 80, `expected yellow, got ${pick.colour}`);
    assert.ok(Math.abs(pick.x - (50 + dx)) < 1);
    assert.ok(Math.abs(pick.y - (50 + dy)) < 1);
  });
});

describe("indicatorFromColour", () => {
  it("returns a ring position for a hex colour", () => {
    const ind = indicatorFromColour("#e70e7f");
    assert.ok(ind);
    assert.ok(ind.x > 0 && ind.x < 100 && ind.y > 0 && ind.y < 100);
  });
});

describe("wheelGradientCss", () => {
  it("is an HSL conic gradient from -90deg", () => {
    assert.match(wheelGradientCss(), /^conic-gradient\(from -90deg/);
    assert.match(wheelGradientCss(), /hsl\(0 /);
  });
});
