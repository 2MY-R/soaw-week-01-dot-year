import { ImageResponse } from "next/og";

export const alt = "Dot Year: a year of moods in 365 coloured dots";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const HUES = [145, 145, 200, 45, 145, 0, 200, 280, 45, 145, 200, 200, 30];

export default function Image() {
  const dots = Array.from({ length: 150 }, (_, i) => {
    const filled = i < 118;
    const hue = HUES[(i * 7) % HUES.length];
    return filled ? `hsl(${hue} 70% 52%)` : "#dfe2e7";
  });

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          gap: 72,
          padding: 72,
          background: "#f6f7f9",
          color: "#1c1917",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 20, width: 420 }}>
          <div style={{ fontSize: 88, fontWeight: 700 }}>Dot Year</div>
          <div style={{ fontSize: 34, color: "#57534e" }}>
            Your year in 365 dots. Colour each day by how it felt.
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, width: 560 }}>
          {dots.map((c, i) => (
            <div key={i} style={{ width: 28, height: 28, borderRadius: 14, background: c }} />
          ))}
        </div>
      </div>
    ),
    size,
  );
}
