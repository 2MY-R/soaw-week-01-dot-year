"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import {
  WHEEL_INNER,
  pickFromWheelPoint,
  type Mood,
} from "@/lib/mood";

const CSS_SIZE = 176;
const PIXEL_SIZE = CSS_SIZE * 2;

function paintWheel(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const size = PIXEL_SIZE;
  canvas.width = size;
  canvas.height = size;
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2;
  const img = ctx.createImageData(size, size);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const pick = pickFromWheelPoint(px - cx + 0.5, py - cy + 0.5, radius);
      const i = (py * size + px) * 4;
      if (!pick) {
        img.data[i + 3] = 0;
        continue;
      }
      const n = parseInt(pick.colour.slice(1), 16);
      img.data[i] = (n >> 16) & 255;
      img.data[i + 1] = (n >> 8) & 255;
      img.data[i + 2] = n & 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

function sample(
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number,
): { colour: string; x: number; y: number } | null {
  const rect = canvas.getBoundingClientRect();
  const xCss = clientX - rect.left;
  const yCss = clientY - rect.top;
  const dx = xCss - rect.width / 2;
  const dy = yCss - rect.height / 2;
  const pick = pickFromWheelPoint(dx, dy, rect.width / 2);
  if (!pick) return null;

  // Prefer the painted pixel so swatch ≡ what you see under the finger.
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const px = Math.round((xCss / rect.width) * canvas.width);
    const py = Math.round((yCss / rect.height) * canvas.height);
    if (px >= 0 && py >= 0 && px < canvas.width && py < canvas.height) {
      const [r, g, b, a] = ctx.getImageData(px, py, 1, 1).data;
      if (a > 0) {
        const hex =
          `#${[r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
        return {
          colour: hex,
          x: (xCss / rect.width) * 100,
          y: (yCss / rect.height) * 100,
        };
      }
    }
  }

  return {
    colour: pick.colour,
    x: (xCss / rect.width) * 100,
    y: (yCss / rect.height) * 100,
  };
}

export function ColorWheel({
  value,
  indicator,
  onPick,
}: {
  value: Mood;
  indicator: { x: number; y: number } | null;
  onPick: (colour: string, ind: { x: number; y: number }) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvasRef.current) paintWheel(canvasRef.current);
  }, []);

  function handlePointer(e: PointerEvent<HTMLDivElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const next = sample(canvas, e.clientX, e.clientY);
    if (next) onPick(next.colour, { x: next.x, y: next.y });
  }

  return (
    <div
      aria-label={value ? `Colour wheel, selected ${value}` : "Colour wheel"}
      tabIndex={0}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        handlePointer(e);
      }}
      onPointerMove={(e) => {
        if (e.buttons === 1) handlePointer(e);
      }}
      className="relative size-44 cursor-crosshair touch-none rounded-full shadow-sm ring-1 ring-border"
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
          inset: `${WHEEL_INNER * 100}%`,
          backgroundColor: value ?? "var(--dot-empty)",
        }}
        aria-hidden
      />
      {indicator && (
        <span
          className="pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
          style={{
            left: `${indicator.x}%`,
            top: `${indicator.y}%`,
            backgroundColor: value ?? "#1c1917",
          }}
          aria-hidden
        />
      )}
    </div>
  );
}
