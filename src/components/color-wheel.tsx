"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import {
  DEFAULT_SV,
  WHEEL_INNER,
  colourFromHue,
  hexToHsv,
  hsvToHex,
  hueFromPoint,
  type Hsv,
  type Mood,
} from "@/lib/mood";

const CSS_SIZE = 224;
const PIXEL_SIZE = CSS_SIZE * 2;
/** Mid-ring radius as % of the box, where the hue knob sits. */
const KNOB_R = ((1 + WHEEL_INNER) / 2) * 50;
/** Square inscribed in the donut hole (with a small margin), as % of the box. */
const SQUARE = WHEEL_INNER * Math.SQRT1_2 * 0.92 * 100;
const SQUARE_INSET = (100 - SQUARE) / 2;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const wrapHue = (h: number) => ((h % 360) + 360) % 360;

function paintRing(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const size = PIXEL_SIZE;
  canvas.width = size;
  canvas.height = size;
  const r = size / 2;
  const img = ctx.createImageData(size, size);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const dx = px - r + 0.5;
      const dy = py - r + 0.5;
      const dist = Math.hypot(dx, dy);
      if (dist < r * WHEEL_INNER || dist > r) continue;
      const n = parseInt(colourFromHue(hueFromPoint(dx, dy)).slice(1), 16);
      const i = (py * size + px) * 4;
      img.data[i] = (n >> 16) & 255;
      img.data[i + 1] = (n >> 8) & 255;
      img.data[i + 2] = n & 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

/**
 * Hue ring around a saturation/brightness square.
 * A drag that starts in the square sets tint/shade; anywhere else it sweeps the hue.
 * Hue is kept locally so it survives greys and black (where hex has no hue).
 */
export function ColorWheel({
  value,
  onPick,
}: {
  value: Mood;
  onPick: (colour: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mode = useRef<"hue" | "sv">("hue");
  const [hsv, setHsv] = useState<Hsv>(() => (value && hexToHsv(value)) || DEFAULT_SV);

  useEffect(() => {
    if (canvasRef.current) paintRing(canvasRef.current);
  }, []);

  function pick(next: Hsv) {
    setHsv(next);
    onPick(hsvToHex(next.h, next.s, next.v));
  }

  function handlePointer(e: PointerEvent<HTMLDivElement>, start: boolean) {
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - rect.left - rect.width / 2;
    const dy = e.clientY - rect.top - rect.height / 2;
    const half = (SQUARE / 100) * (rect.width / 2);
    if (start) mode.current = Math.abs(dx) <= half && Math.abs(dy) <= half ? "sv" : "hue";

    if (mode.current === "sv") {
      pick({ ...hsv, s: clamp01((dx + half) / (2 * half)), v: clamp01(1 - (dy + half) / (2 * half)) });
    } else if (Math.hypot(dx, dy) > 4) {
      pick({ ...hsv, h: hueFromPoint(dx, dy) });
    }
  }

  function ringKey(e: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key];
    if (!step) return;
    e.preventDefault();
    pick({ ...hsv, h: wrapHue(hsv.h + step) });
  }

  function squareKey(e: KeyboardEvent<HTMLDivElement>) {
    const d = { ArrowRight: [0.05, 0], ArrowLeft: [-0.05, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] }[e.key];
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    pick({ ...hsv, s: clamp01(hsv.s + d[0]), v: clamp01(hsv.v + d[1]) });
  }

  const rad = ((hsv.h - 90) * Math.PI) / 180;
  const pureHue = hsvToHex(hsv.h, 1, 1);

  return (
    <div
      role="slider"
      aria-label="Hue"
      aria-valuemin={0}
      aria-valuemax={359}
      aria-valuenow={Math.round(hsv.h)}
      aria-valuetext={`Hue ${Math.round(hsv.h)} degrees`}
      tabIndex={0}
      onKeyDown={ringKey}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        handlePointer(e, true);
      }}
      onPointerMove={(e) => {
        if (e.buttons === 1) handlePointer(e, false);
      }}
      className="relative cursor-crosshair touch-none rounded-full shadow-sm ring-1 ring-border"
      style={{ width: CSS_SIZE, height: CSS_SIZE }}
    >
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 size-full rounded-full"
        aria-hidden
      />
      <span
        className="pointer-events-none absolute left-1/2 top-1/2 h-0.5 origin-left bg-white/90 shadow"
        style={{
          width: `${(1 - WHEEL_INNER) * 50}%`,
          transform: `rotate(${hsv.h - 90}deg) translateX(${(WHEEL_INNER * CSS_SIZE) / 2}px)`,
        }}
        aria-hidden
      />
      <span
        className="pointer-events-none absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md"
        style={{
          left: `${50 + Math.cos(rad) * KNOB_R}%`,
          top: `${50 + Math.sin(rad) * KNOB_R}%`,
          backgroundColor: pureHue,
        }}
        aria-hidden
      />

      <div
        role="slider"
        aria-label="Saturation and brightness"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(hsv.s * 100)}
        aria-valuetext={`Saturation ${Math.round(hsv.s * 100)}%, brightness ${Math.round(hsv.v * 100)}%`}
        tabIndex={0}
        onKeyDown={squareKey}
        className="absolute rounded-sm ring-1 ring-black/10"
        style={{
          inset: `${SQUARE_INSET}%`,
          background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${pureHue})`,
        }}
      >
        {value && (
          <span
            className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md ring-1 ring-black/30"
            style={{
              left: `${hsv.s * 100}%`,
              top: `${(1 - hsv.v) * 100}%`,
              backgroundColor: value,
            }}
            aria-hidden
          />
        )}
      </div>
    </div>
  );
}
