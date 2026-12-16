"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger, MQ } from "@/lib/motion";
import { setLenis } from "@/lib/scroll";

/**
 * Lenis smooth scroll driven by GSAP's ticker so ScrollTrigger scrubs and
 * Lenis share one RAF — no double loops, no desync. Disabled entirely under
 * prefers-reduced-motion (native scrolling is restored).
 */
export default function SmoothScroll() {
  useEffect(() => {
    // Mobile address-bar show/hide must not re-measure every trigger.
    ScrollTrigger.config({ ignoreMobileResize: true });
    const media = window.matchMedia(MQ.reduce);
    let lenis: Lenis | null = null;
    const tick = (time: number) => lenis?.raf(time * 1000);

    const start = () => {
      if (lenis || media.matches) return;
      lenis = new Lenis({
        duration: 1.15,
        easing: (t) => 1 - Math.pow(1 - t, 4),
        smoothWheel: true,
        // touch keeps native scrolling (syncTouch off) — Lenis only smooths wheels
        touchMultiplier: 1.2,
      });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      setLenis(lenis);
    };
    const stop = () => {
      gsap.ticker.remove(tick);
      lenis?.destroy();
      lenis = null;
      setLenis(null);
    };
    const onChange = () => (media.matches ? stop() : start());

    start();
    media.addEventListener("change", onChange);

    // Fonts shift layout once loaded — recompute every trigger position.
    document.fonts?.ready.then(() => ScrollTrigger.refresh());

    return () => {
      media.removeEventListener("change", onChange);
      stop();
    };
  }, []);

  return null;
}
