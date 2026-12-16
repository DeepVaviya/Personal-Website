"use client";

import { useEffect, useLayoutEffect, type RefObject } from "react";
import { gsap, MQ, type MotionConditions } from "@/lib/motion";

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Scoped, auto-cleaning GSAP setup.
 *
 * Wraps gsap.matchMedia() so every tween / ScrollTrigger created inside `setup`
 * is reverted on unmount AND re-created when a media condition flips
 * (e.g. the user toggles prefers-reduced-motion or resizes past the breakpoint).
 *
 * `setup` may return a cleanup function for non-GSAP resources
 * (event listeners, tickers, observers).
 */
export function useMotion(
  scope: RefObject<HTMLElement | null>,
  setup: (c: MotionConditions, root: HTMLElement, ctx: gsap.Context) => void | (() => void),
) {
  useIsoLayoutEffect(() => {
    const root = scope.current;
    if (!root) return;
    const mm = gsap.matchMedia(root);
    mm.add(MQ, (ctx) => setup(ctx.conditions as MotionConditions, root, ctx));
    return () => mm.revert();
    // Setup is bound once per mount; gsap.matchMedia re-runs it when conditions change.
  }, []);
}
