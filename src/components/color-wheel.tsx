"use client";

import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { WHEEL_INNER, colourFromHue, hueFromPoint, hueOf, type Mood } from "@/lib/mood";

const CSS_SIZE = 176;
const PIXEL_SIZE = CSS_SIZE * 2;
/** Mid-ring radius as % of the box, where the knob sits. */
const KNOB_R = ((1 + WHEEL_INNER) / 2) * 50;

function paintWheel(canvas: HTMLCanvasElement) {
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

/** Hue-only picker: drag anywhere to sweep the knob around the ring. */
export function ColorWheel({
  value,
  onPick,
}: {
  value: Mood;
  onPick: (colour: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hue = value ? hueOf(value) : null;

  useEffect(() => {
    if (canvasRef.current) paintWheel(canvasRef.current);
  }, []);

  function handlePointer(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - rect.left - rect.width / 2;
    const dy = e.clientY - rect.top - rect.height / 2;
    if (Math.hypot(dx, dy) < 4) return;
    onPick(colourFromHue(hueFromPoint(dx, dy)));
  }

  function handleKey(e: KeyboardEvent<HTMLDivElement>) {
    const step = e.key === "ArrowRight" || e.key === "ArrowUp" ? 5 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -5 : 0;
    if (!step) return;
    e.preventDefault();
    onPick(colourFromHue((((hue ?? 0) + step) % 360 + 360) % 360));
  }

  const rad = hue === null ? 0 : ((hue - 90) * Math.PI) / 180;

  return (
    <div
      role="slider"
      aria-label="Colour"
      aria-valuemin={0}
      aria-valuemax={359}
      aria-valuenow={hue === null ? undefined : Math.round(hue)}
      aria-valuetext={value ? `Hue ${Math.round(hue ?? 0)} degrees` : "No colour"}
      tabIndex={0}
      onKeyDown={handleKey}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        handlePointer(e);
      }}
      onPointerMove={(e) => {
        if (e.buttons === 1) handlePointer(e);
      }}
      className="relative cursor-grab touch-none rounded-full shadow-sm ring-1 ring-border active:cursor-grabbing"
      style={{ width: CSS_SIZE, height: CSS_SIZE }}
    >
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 size-full rounded-full"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute rounded-full border border-dot-border shadow-inner"
        style={{
          inset: `${((1 - WHEEL_INNER) / 2) * 100}%`,
          backgroundColor: value ?? "var(--dot-empty)",
        }}
        aria-hidden
      />
      {hue !== null && (
        <>
          <span
            className="pointer-events-none absolute left-1/2 top-1/2 h-0.5 origin-left bg-white/90 shadow"
            style={{
              width: `${(1 - WHEEL_INNER) * 50}%`,
              transform: `rotate(${hue - 90}deg) translateX(${(WHEEL_INNER * CSS_SIZE) / 2}px)`,
            }}
            aria-hidden
          />
          <span
            className="pointer-events-none absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md"
            style={{
              left: `${50 + Math.cos(rad) * KNOB_R}%`,
              top: `${50 + Math.sin(rad) * KNOB_R}%`,
              backgroundColor: value ?? undefined,
            }}
            aria-hidden
          />
        </>
      )}
    </div>
  );
}
