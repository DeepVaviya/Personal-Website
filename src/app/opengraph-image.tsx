import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { person } from "@/lib/data";

/** Link-preview card (LinkedIn, WhatsApp, X, Slack…). Rendered once at build time. */
export const dynamic = "force-static";
export const alt = `${person.name} — ${person.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PAPER = "#F8F8F6";
const INK = "#17181C";
const MUTED = "#606570";
const ACCENT = "#315BFF";

export default async function OpengraphImage() {
  const dir = join(process.cwd(), "assets/og");
  const [sans, serif, mono] = await Promise.all([
    readFile(join(dir, "InterTight-Medium.ttf")),
    readFile(join(dir, "InstrumentSerif-Italic.ttf")),
    readFile(join(dir, "JetBrainsMono-Medium.ttf")),
  ]);

  const label = { fontFamily: "Mono", fontSize: 18, letterSpacing: 2.5, textTransform: "uppercase" as const };

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "52px 64px",
          background: PAPER,
          color: INK,
          fontFamily: "Sans",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", justifyContent: "space-between", ...label, color: MUTED }}>
            <span>{person.role}</span>
            <span>{person.location}</span>
          </div>
          <div style={{ display: "flex", height: 1, marginTop: 16, background: "rgba(23,24,28,0.16)" }} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", lineHeight: 0.84 }}>
          <div style={{ display: "flex", fontSize: 220, letterSpacing: -14 }}>{person.firstName}</div>
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              fontFamily: "Serif",
              fontStyle: "italic",
              fontSize: 220,
              letterSpacing: -4,
              marginTop: -10,
            }}
          >
            {person.lastName}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ display: "flex", fontSize: 34, letterSpacing: -0.8 }}>
            I build&nbsp;
            <span style={{ fontFamily: "Serif", fontStyle: "italic", color: ACCENT }}>AI systems</span>
            &nbsp;&amp; scalable web apps.
          </div>
          <div style={{ display: "flex", ...label, color: INK }}>deepvaviya.netlify.app</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Sans", data: sans, weight: 500, style: "normal" },
        { name: "Serif", data: serif, weight: 400, style: "italic" },
        { name: "Mono", data: mono, weight: 500, style: "normal" },
      ],
    },
  );
}
