"use client";

/**
 * Stage state — the bridge between the DOM choreography and the WebGL engine.
 *
 * Section components drive these plain numbers with GSAP timelines and
 * ScrollTriggers (one shared ticker). The engine (dynamically imported, see
 * src/webgl) only *reads* them every frame and writes uniforms / transforms.
 * Nothing here imports three.js, so the main bundle stays light.
 */

export type GLStatus = "idle" | "loading" | "ready" | "failed";

export const stage = {
  status: "idle" as GLStatus,

  /** Pointer in -1..1 (fine pointers only; stays 0 on touch). */
  pointer: { x: 0, y: 0 },

  /** Opening sequence: fragments → monogram (0..1), light-beam sweep (0..1). */
  intro: { assemble: 0, beam: 0 },

  /** DV monogram rig, written by the hero / about timelines. */
  mono: {
    rot: 0, // extra yaw in radians (hero 0-20%)
    explode: 0, // mechanical layers separate (20-45%)
    core: 0, // internal luminous structure (20-70%)
    dolly: 0, // camera travels between components (45-70%)
    light: 0, // studio light rotation (45-70%)
    frame: 0, // components move aside to frame the portrait (70-100%)
    leave: 0, // components clear out after About
  },

  /** Finale monogram in the contact section: 0 scattered → 1 reassembled. */
  finale: { p: 0 },

  /** Selected-work showcase. */
  work: {
    open: 0, // lid opens + camera swings from the side
    pos: 0, // continuous project position 0..n-1
    velocity: 0, // scroll velocity, for reactive props
    prefetch: false,
  },

  /** Capabilities core: p = 0..1 through the section, focus = highlighted layer. */
  caps: { p: 0, focus: 0 },

  /** Scene visibility weights (0 = skip rendering). */
  vis: { mono: 1, work: 0, caps: 0 },
  /** Which choreography the monogram follows. */
  monoMode: "hero" as "hero" | "finale",
};

export type Stage = typeof stage;

/* ─── Monogram gates ─────────────────────────────────────────────────────
 * The sculpture lives in the hero/about stretch and returns in the contact
 * finale. Each region toggles its gate; rendering happens only while open.
 */
const gates = { hero: true, finale: false };
export function setMonoGate(which: keyof typeof gates, on: boolean) {
  gates[which] = on;
  stage.vis.mono = gates.hero || gates.finale ? 1 : 0;
  stage.monoMode = gates.finale ? "finale" : "hero";
}

/* ─── Anchors ───────────────────────────────────────────────────────────────
 * Layout lives in CSS. Each 3D object is told *where* to sit by an empty DOM
 * box (data-anchor). The engine reads the box each frame while the scene is
 * visible (reads only, at the start of its tick — no forced layout), so 3D
 * placement follows every breakpoint, sticky stage and parallax for free.
 */
const anchors = new Map<string, HTMLElement>();

export function setAnchor(name: string, el: HTMLElement | null) {
  if (el) anchors.set(name, el);
  else anchors.delete(name);
}

export function readAnchor(name: string): DOMRect | null {
  const el = anchors.get(name);
  if (!el || !el.isConnected) return null;
  return el.getBoundingClientRect();
}

/* ─── Engine lifecycle events ───────────────────────────────────────────── */
type Listener = (s: GLStatus) => void;
const listeners = new Set<Listener>();

export function onGLStatus(cb: Listener) {
  listeners.add(cb);
  cb(stage.status);
  return () => {
    listeners.delete(cb);
  };
}

export function setGLStatus(s: GLStatus) {
  stage.status = s;
  const html = document.documentElement;
  html.classList.toggle("gl-ready", s === "ready");
  if (s === "failed") {
    html.classList.remove("gl-on");
    html.classList.add("gl-off");
  }
  listeners.forEach((l) => l(s));
}

/** True when the page is running the WebGL experience (decided before paint). */
export function glWanted() {
  return typeof document !== "undefined" && document.documentElement.classList.contains("gl-on");
}
