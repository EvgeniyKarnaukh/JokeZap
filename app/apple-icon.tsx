import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          borderRadius: 44,
          background: "#d5fc4b",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg width="132" height="132" viewBox="0 0 64 64" fill="none">
          <path d="M15 12h34a7 7 0 0 1 7 7v20a7 7 0 0 1-7 7H32l-11 9v-9h-6a7 7 0 0 1-7-7V19a7 7 0 0 1 7-7Z" fill="#171817" />
          <path d="m35 16-13 18h9l-2 15 14-21h-9l1-12Z" fill="#d5fc4b" />
        </svg>
      </div>
    ),
    size,
  );
}
