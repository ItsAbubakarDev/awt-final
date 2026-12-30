import { ImageResponse } from "next/og";
import { TagMark } from "@/lib/tag-mark";

export const alt = "CUI Lab Loans: borrow lab equipment at COMSATS";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  const cells = Array.from({ length: 12 }, (_, i) => i < 8);
  return new ImageResponse(
    <div style={{ width: 1200, height: 630, background: "#edf0f3", display: "flex", flexDirection: "column", padding: 80, color: "#0f1c2e" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <TagMark size={72} />
        <div style={{ fontSize: 36, fontWeight: 600 }}>CUI Lab Loans</div>
      </div>
      <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, marginTop: 70, maxWidth: 950 }}>
        Borrow lab equipment without the paperwork queue.
      </div>
      <div style={{ display: "flex", gap: 12, marginTop: "auto" }}>
        {cells.map((free, i) => (
          <div key={i} style={{ width: 44, height: 44, borderRadius: 4, border: `3px solid ${free ? "#8a6a00" : "#b8c1cc"}`, background: free ? "#f4c430" : "#ffffff" }} />
        ))}
      </div>
    </div>,
    size,
  );
}
