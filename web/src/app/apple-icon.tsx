import { ImageResponse } from "next/og";
import { TagMark } from "@/lib/tag-mark";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ width: 180, height: 180, background: "#edf0f3", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <TagMark size={132} />
    </div>,
    size,
  );
}
