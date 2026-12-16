"use client";

/**
 * Motion tokens — the single source of truth for the site's motion language.
 *
 * Derived from the reference files:
 *   - expo-out  cubic-bezier(0.16, 1, 0.3, 1)    → primary entrance curve (every file)
 *   - spring    cubic-bezier(0.34, 1.56, 0.64, 1) → pills, chips, toggles (overshoot)
 *   - exits run ~3× faster than entrances (0.6s in / 0.2s out)
 */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CustomEase } from "gsap/CustomEase";

let registered = false;

export function registerGsap() {
  if (registered || typeof window === "undefined") return;
  gsap.registerPlugin(ScrollTrigger, CustomEase);
  CustomEase.create("expo", "0.16,1,0.3,1");
  CustomEase.create("spring", "0.34,1.56,0.64,1");
  CustomEase.create("glide", "0.65,0,0.35,1"); // symmetric in-out for scrubbed moves
  gsap.defaults({ ease: "expo", duration: 0.9 });
  registered = true;
}

registerGsap();

export const EASE = {
  out: "expo",
  spring: "spring",
  glide: "glide",
  exit: "power1.in",
} as const;

export const DUR = {
  enter: 1.1,
  base: 0.7,
  exit: 0.2,
} as const;

export const STAGGER = {
  letter: 0.03,
  word: 0.06,
  row: 0.08,
} as const;

/** Media conditions shared by every gsap.matchMedia() call. */
export const MQ = {
  motion: "(prefers-reduced-motion: no-preference)",
  reduce: "(prefers-reduced-motion: reduce)",
  desktop: "(min-width: 768px)",
  /** the wide, landscape composition (sticky side-by-side stages) */
  wide: "(min-width: 1024px) and (min-aspect-ratio: 1/1)",
  fine: "(hover: hover) and (pointer: fine)",
} as const;

export type MotionConditions = {
  motion: boolean;
  reduce: boolean;
  desktop: boolean;
  wide: boolean;
  fine: boolean;
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export { gsap, ScrollTrigger };
