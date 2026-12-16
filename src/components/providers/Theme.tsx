"use client";

import { useEffect } from "react";
import { gsap, ScrollTrigger } from "@/lib/motion";
import { projects } from "@/lib/data";
import { stage } from "@/lib/stage";

type RGB = [number, number, number];
type Chapter = { bg: RGB; fg: RGB; muted: RGB; accent: RGB };

const hex = (h: string): RGB => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const INK = hex("#17181c");
const PEARL = hex("#f8f8f6");
const SLATE = hex("#606570");
const ELECTRIC = hex("#315bff");
const ICE = hex("#c9e5ff");

/* Liquid Titanium — mostly light chapters, a few deep ones for contrast. */
const COLORS: Record<string, Chapter> = {
  pearl: { bg: PEARL, fg: INK, muted: SLATE, accent: ELECTRIC },
  ivory: { bg: hex("#f3f0ea"), fg: INK, muted: hex("#62605c"), accent: ELECTRIC },
  platinum: { bg: hex("#eaecef"), fg: INK, muted: hex("#5a5f69"), accent: ELECTRIC },
  midnight: { bg: hex("#101216"), fg: PEARL, muted: hex("#a9aeb8"), accent: ICE },
  graphite: { bg: INK, fg: PEARL, muted: hex("#a9aeb8"), accent: ICE },
};
// each project brings its own environment into the Work chapter
const LOOKS: Chapter[] = projects.map((p) => ({
  bg: hex(p.look.bg),
  fg: hex(p.look.fg),
  muted: hex(p.look.muted),
  accent: hex(p.look.color), // violet / champagne on the dark ones, inks on the light ones
}));

const rgb = (c: number[]) => `rgb(${c[0] | 0} ${c[1] | 0} ${c[2] | 0})`;
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mixChapter = (a: Chapter, b: Chapter, t: number): Chapter => ({
  bg: mix(a.bg, b.bg, t),
  fg: mix(a.fg, b.fg, t),
  muted: mix(a.muted, b.muted, t),
  accent: mix(a.accent, b.accent, t),
});

/** The Work chapter follows the project on the laptop (same seam as the screen wipe). */
function workChapter(): Chapter {
  const n = LOOKS.length;
  const pos = Math.min(n - 1, Math.max(0, stage.work.pos));
  const i = Math.min(Math.floor(pos), n - 2);
  const x = Math.min(1, Math.max(0, (pos - i - 0.28) / 0.44));
  return mixChapter(LOOKS[i], LOOKS[i + 1], x * x * (3 - 2 * x));
}

/**
 * Chapter colours. Every section declares data-theme; while scrolling, the
 * page background blends between chapters as each one crosses the middle of
 * the viewport (pearl → ivory → project environments → … → midnight → pearl).
 * Sections stay transparent, so the WebGL layer sits between this colour and
 * the content. Text, muted text and the accent are blended with it, so every
 * chapter stays legible mid-change. Positions are cached on refresh; the blend
 * runs on the shared ticker and only writes when a colour actually changes.
 */
export default function Theme() {
  useEffect(() => {
    const html = document.documentElement;
    if (!html.classList.contains("motion")) return;

    type Mark = { el: HTMLElement; top: number; bottom: number; name: string; key: string };
    let marks: Mark[] = [];
    let vh = window.innerHeight;
    let lastDark: boolean | null = null;
    let lastKey = "";
    const chapter = (name: string) => (name === "work" ? workChapter() : (COLORS[name] ?? COLORS.pearl));

    const measure = () => {
      vh = window.innerHeight;
      lastKey = "";
      marks = Array.from(document.querySelectorAll<HTMLElement>("[data-theme]")).map((el) => {
        const r = el.getBoundingClientRect();
        return {
          el,
          top: r.top + window.scrollY,
          bottom: r.bottom + window.scrollY,
          name: el.dataset.theme ?? "pearl",
          key: "",
        };
      });
    };

    const apply = () => {
      if (!marks.length) return;
      const probe = window.scrollY + vh * 0.5;
      let c = chapter(marks[0].name);
      for (let i = 1; i < marks.length; i++) {
        const m = marks[i];
        const a = m.top - vh * 0.42;
        const b = m.top - vh * 0.02;
        const x = Math.min(1, Math.max(0, (probe - a) / (b - a)));
        if (x <= 0) break;
        const t = x * x * (3 - 2 * x);
        c = t >= 1 ? chapter(m.name) : mixChapter(c, chapter(m.name), t);
      }
      // Write on the chapters near the viewport only — on <html> an inherited
      // custom property would restyle the whole document every frame.
      const key = rgb(c.bg) + rgb(c.fg) + rgb(c.muted) + rgb(c.accent);
      if (key !== lastKey) {
        lastKey = key;
        document.body.style.backgroundColor = rgb(c.bg);
      }
      const lo = window.scrollY - vh;
      const hi = window.scrollY + vh * 2;
      for (const m of marks) {
        if (m.key === key || m.bottom < lo || m.top > hi) continue;
        m.key = key;
        m.el.style.setProperty("--bg", rgb(c.bg));
        m.el.style.setProperty("--fg", rgb(c.fg));
        m.el.style.setProperty("--fg-muted", rgb(c.muted));
        m.el.style.setProperty("--accent", rgb(c.accent));
      }
      // the header and focus rings follow the light/dark of what's behind them
      const dark = c.bg[0] + c.bg[1] + c.bg[2] < 330;
      if (dark !== lastDark) {
        html.classList.toggle("theme-dark", dark);
        lastDark = dark;
      }
    };

    const onRefresh = () => {
      measure();
      apply();
    };
    ScrollTrigger.addEventListener("refresh", onRefresh);
    // the ticker (not a scroll callback) so the Work chapter can follow the
    // project position written by its own trigger in the same frame
    gsap.ticker.add(apply);
    onRefresh();

    return () => {
      ScrollTrigger.removeEventListener("refresh", onRefresh);
      gsap.ticker.remove(apply);
      document.body.style.backgroundColor = "";
      html.classList.remove("theme-dark");
      marks.forEach((m) => ["--bg", "--fg", "--fg-muted", "--accent"].forEach((v) => m.el.style.removeProperty(v)));
    };
  }, []);

  return null;
}
