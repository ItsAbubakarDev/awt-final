/** The asset-tag logo drawn with plain elements, for ImageResponse (icons and the social card). */
export function TagMark({ size }: { size: number }) {
  const u = size / 32;
  return (
    <div style={{ width: size, height: size, display: "flex", position: "relative" }}>
      <div
        style={{
          position: "absolute", left: 3 * u, top: 3 * u, width: 26 * u, height: 26 * u,
          background: "#f4c430", border: `${2.2 * u}px solid #0f1c2e`, borderRadius: 3 * u, display: "flex",
        }}
      />
      <div style={{ position: "absolute", left: 19 * u, top: 8 * u, width: 5 * u, height: 5 * u, borderRadius: 9 * u, background: "#0f1c2e" }} />
      <div style={{ position: "absolute", left: 9 * u, top: 16 * u, width: 11 * u, height: 2.6 * u, borderRadius: 2 * u, background: "#0f1c2e" }} />
      <div style={{ position: "absolute", left: 9 * u, top: 21 * u, width: 7 * u, height: 2.6 * u, borderRadius: 2 * u, background: "#0f1c2e" }} />
    </div>
  );
}
