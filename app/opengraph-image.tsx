import { ImageResponse } from "next/og";

export const alt = "JokeZap — a little laugh goes a long way";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "72px",
          background: "#171817",
          color: "#fff",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 690 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 34, fontWeight: 700 }}>
            <svg width="38" height="38" viewBox="0 0 64 64" fill="none">
              <path d="m35 8-20 27h14l-3 21 24-31H35l4-17Z" fill="#d5fc4b" />
            </svg>
            <span>JokeZap</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 54, fontSize: 76, fontWeight: 800, lineHeight: 1.08, letterSpacing: -3 }}>
            A little laugh
            goes a long way.
          </div>
          <div style={{ marginTop: 28, color: "#c5c7c0", fontSize: 28 }}>
            Quick, clean jokes for every mood.
          </div>
        </div>
        <div
          style={{
            width: 270,
            height: 270,
            borderRadius: 70,
            background: "#d5fc4b",
            color: "#171817",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg width="178" height="178" viewBox="0 0 64 64" fill="none">
            <path d="M15 12h34a7 7 0 0 1 7 7v20a7 7 0 0 1-7 7H32l-11 9v-9h-6a7 7 0 0 1-7-7V19a7 7 0 0 1 7-7Z" fill="#171817" />
            <path d="m35 16-13 18h9l-2 15 14-21h-9l1-12Z" fill="#d5fc4b" />
          </svg>
        </div>
      </div>
    ),
    size,
  );
}
