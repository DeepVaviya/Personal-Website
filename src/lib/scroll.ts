"use client";

import type Lenis from "lenis";

/** Module-level handle to the active Lenis instance (null when reduced motion is on). */
let instance: Lenis | null = null;

export function setLenis(l: Lenis | null) {
  instance = l;
}

export function getLenis() {
  return instance;
}

/** Current scroll velocity in px/frame — 0 when smooth scroll is disabled. */
export function getScrollVelocity() {
  return instance?.velocity ?? 0;
}

/** Scroll to a selector / element / offset, through Lenis when available. */
export function scrollToTarget(target: string | HTMLElement | number) {
  if (instance) {
    instance.scrollTo(target, { duration: 1.4, offset: 0 });
    return;
  }
  if (typeof target === "number") {
    window.scrollTo({ top: target });
    return;
  }
  const el = typeof target === "string" ? document.querySelector(target) : target;
  el?.scrollIntoView();
}
