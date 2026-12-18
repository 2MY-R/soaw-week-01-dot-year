import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const COLOURS = ["#22c55e", "#0ea5e9", "#f59e0b", "#22c55e", "#ef4444", "#0ea5e9", "#a855f7", "#22c55e", "#f59e0b"];

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexWrap: "wrap",
          alignContent: "center",
          justifyContent: "center",
          gap: 14,
          padding: 30,
          background: "#1c1917",
        }}
      >
        {COLOURS.map((c, i) => (
          <div key={i} style={{ width: 30, height: 30, borderRadius: 15, background: c }} />
        ))}
      </div>
    ),
    size,
  );
}
