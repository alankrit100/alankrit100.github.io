import { ImageResponse } from "next/og";
import { SILHOUETTE } from "@/lib/silhouette-path";

/** The picture shown when the link is shared. The file ending matters: GitHub Pages goes by it. */
export const dynamic = "force-static";
const size = { width: 1200, height: 630 };

/** The site's headline font. Falls back to the default if Google Fonts is unreachable. */
async function headlineFont() {
  try {
    const css = await (await fetch("https://fonts.googleapis.com/css2?family=Tektur:wght@800")).text();
    const url = css.match(/src: url\((.+?)\) format\('truetype'\)/)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

export async function GET() {
  const font = await headlineFont();
  // Five of the same outline: the crew
  const crew = [
    { x: 118, y: 150, k: 2.7 },
    { x: 812, y: 150, k: 2.7 },
    { x: 262, y: 104, k: 3.3 },
    { x: 606, y: 104, k: 3.3 },
    { x: 396, y: 34, k: 4.05 },
  ];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#070a10", color: "#f1f3f6", fontFamily: font ? "Tektur" : undefined }}>
        <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: "absolute", left: 0, top: 0 }}>
          <defs>
            <radialGradient id="g"><stop offset="0" stopColor="#fff0ea" /><stop offset="0.35" stopColor="#ff5a2e" /><stop offset="0.7" stopColor="#5e2417" /><stop offset="1" stopColor="#070a10" /></radialGradient>
            <linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#070a10" stopOpacity="0" /><stop offset="1" stopColor="#070a10" /></linearGradient>
          </defs>
          <ellipse cx="600" cy="270" rx="720" ry="400" fill="url(#g)" />
          {crew.map((c, i) => (
            <path key={i} d={SILHOUETTE} transform={`translate(${c.x} ${c.y}) scale(${c.k})`} fill="#070a10" stroke="#ffc3b0" strokeWidth={0.45} />
          ))}
          <rect y="270" width="1200" height="150" fill="url(#f)" />
          <rect y="419" width="1200" height="211" fill="#070a10" />
        </svg>
        <div style={{ position: "absolute", top: 384, width: 1200, display: "flex", justifyContent: "center", fontSize: 132, letterSpacing: -6 }}>A crew of one</div>
        <div style={{ position: "absolute", bottom: 38, width: 1200, display: "flex", justifyContent: "center", fontSize: 38, color: "#ff5a2e" }}>Alankrit S Bajoria</div>
      </div>
    ),
    { ...size, fonts: font ? [{ name: "Tektur", data: font, weight: 800 }] : undefined },
  );
}
