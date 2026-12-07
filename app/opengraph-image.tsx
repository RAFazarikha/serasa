import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

export const alt = `${site.name} — ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 96,
          background: "#2E4275",
          color: "#E6D0F6",
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline" }}>
          <span style={{ fontSize: 210, fontWeight: 700, letterSpacing: -4, lineHeight: 1 }}>{site.name}</span>
          <span style={{ fontSize: 56, marginLeft: 20, color: "#FEF2C2" }}>kita</span>
        </div>
        <div style={{ marginTop: 36, fontSize: 48, color: "#FEF2C2" }}>{site.tagline}</div>
        <div style={{ marginTop: 56, fontSize: 30, opacity: 0.8 }}>{site.displayHost}</div>
      </div>
    ),
    size,
  );
}
