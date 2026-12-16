"use client";

import { useEffect, useRef } from "react";
import { ScrollTrigger } from "@/lib/motion";
import { setGLStatus } from "@/lib/stage";

/**
 * The single, persistent WebGL canvas. three.js and every scene are loaded
 * with a dynamic import *after* the HTML has rendered, so the first paint and
 * the hero text never wait for 3D. If WebGL can't start (or the context is
 * lost), the page switches to its designed fallback visuals.
 */
export default function WebGLStage() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const html = document.documentElement;
    if (!canvas || !html.classList.contains("gl-on")) return;

    let cancelled = false;
    let dispose: (() => void) | null = null;
    const fail = () => {
      setGLStatus("failed");
      requestAnimationFrame(() => ScrollTrigger.refresh());
    };
    // Slow network: show the SVG monogram rather than an empty hero.
    const slow = window.setTimeout(() => html.classList.add("gl-slow"), 2500);

    setGLStatus("loading");
    import("@/webgl/engine")
      .then((m) => m.createEngine(canvas, fail))
      .then((engine) => {
        if (cancelled) return engine.dispose();
        dispose = engine.dispose;
        window.clearTimeout(slow);
        setGLStatus("ready");
      })
      .catch((err) => {
        if (cancelled) return;
        console.warn("[webgl] falling back:", err);
        window.clearTimeout(slow);
        fail();
      });

    return () => {
      cancelled = true;
      window.clearTimeout(slow);
      dispose?.();
    };
  }, []);

  return <canvas ref={ref} className="gl-canvas" aria-hidden="true" />;
}
