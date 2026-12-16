"use client";

import { useEffect, useState } from "react";
import { skipIntro } from "@/lib/intro";

/**
 * Keyboard / screen-reader escape hatch for the opening: a skip control that
 * appears on focus during the first seconds of a first visit. The intro never
 * blocks scrolling or input, so this simply fast-forwards the visuals.
 */
export default function IntroGate() {
  const [live, setLive] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    if (!html.classList.contains("motion") || html.classList.contains("seen")) return;
    const on = window.setTimeout(() => setLive(true), 0);
    const off = window.setTimeout(() => setLive(false), 3200);
    return () => {
      window.clearTimeout(on);
      window.clearTimeout(off);
    };
  }, []);

  if (!live) return null;
  return (
    <button type="button" className="skip-link" style={{ left: "auto", right: "1rem" }} onClick={() => { skipIntro(); setLive(false); }}>
      Skip intro
    </button>
  );
}
