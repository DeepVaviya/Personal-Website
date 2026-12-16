"use client";

import { useLayoutEffect } from "react";

/**
 * Insurance for the pre-paint flags on <html> (motion / gl-on / gl-off / seen).
 * If React ever has to re-create the document — e.g. a host or extension
 * injects markup and hydration falls back to a client render — the attributes
 * set by the inline script are lost. This re-applies the same rules before any
 * section sets up its animations. Keep in step with `introScript` in layout.tsx.
 * Rendered first in <body>, so its layout effect runs before the sections'.
 */
export default function HtmlFlags() {
  useLayoutEffect(() => {
    const c = document.documentElement.classList;
    if (c.contains("gl-on") || c.contains("gl-off")) return; // flags intact
    try {
      if (sessionStorage.getItem("dv-intro-seen")) c.add("seen");
    } catch {}
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      c.add("gl-off");
      return;
    }
    c.add("motion");
    const gl = new URLSearchParams(location.search).get("gl") !== "0" && "WebGLRenderingContext" in window;
    c.add(gl ? "gl-on" : "gl-off");
  }, []);
  return null;
}
