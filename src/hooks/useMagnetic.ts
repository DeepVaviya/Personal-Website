"use client";

import { useEffect, type RefObject } from "react";
import { gsap, MQ } from "@/lib/motion";

/**
 * Magnetic pull toward the pointer (invented).
 * Uses gsap.quickTo so moves are a single reused tween, then releases with
 * an elastic settle — same elastic family the team-fan reference uses.
 */
export function useMagnetic(ref: RefObject<HTMLElement | null>, strength = 0.35) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia(MQ.fine).matches || window.matchMedia(MQ.reduce).matches) return;

    const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "expo" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "expo" });

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * strength);
      yTo((e.clientY - (r.top + r.height / 2)) * strength);
    };
    const onLeave = () => {
      gsap.to(el, { x: 0, y: 0, duration: 1, ease: "elastic.out(1, 0.45)", overwrite: true });
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      gsap.killTweensOf(el);
      gsap.set(el, { clearProps: "x,y" });
    };
  }, [ref, strength]);
}
