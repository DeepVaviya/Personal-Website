/**
 * Quality tiers + an adaptive governor driven by *measured* frame times.
 *
 *  high   — desktop-class GPU: full geometry, anisotropic brushed metal,
 *           all environment props, DPR up to 2
 *  medium — phones / tablets / modest laptops: lighter geometry, fewer
 *           instances, DPR up to 1.5 (starts at 1.25)
 *  low    — software rasterisers, ≤2 cores or ≤2 GB: minimal geometry,
 *           no anisotropy, DPR ≤ 1
 *
 * `?quality=high|medium|low` overrides detection (used for testing).
 */
export type Tier = "high" | "medium" | "low";

export interface QualitySettings {
  tier: Tier;
  dprMax: number;
  dprMin: number;
  dprStart: number;
  curveSegments: number;
  bevelSegments: number;
  anisotropy: boolean;
  keys: boolean; // instanced keyboard keys
  props: number; // 0..1 density of environment props
  screenRes: number; // composed screen texture width
}

export function detectTier(gl: WebGLRenderingContext | WebGL2RenderingContext): Tier {
  const forced = new URLSearchParams(location.search).get("quality");
  if (forced === "high" || forced === "medium" || forced === "low") return forced;

  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency || 4;
  const mem = nav.deviceMemory ?? 8;
  const coarse = matchMedia("(pointer: coarse)").matches;
  let renderer = "";
  try {
    renderer = String(gl.getParameter(gl.RENDERER) || "");
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (ext) renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || renderer);
  } catch {}
  const software = /swiftshader|llvmpipe|software|basic render|mesa offscreen/i.test(renderer);

  if (software || cores <= 2 || mem <= 2) return "low";
  if (coarse || cores <= 4 || mem <= 4 || Math.min(screen.width, screen.height) < 600) return "medium";
  return "high";
}

export function settingsFor(tier: Tier): QualitySettings {
  const dpr = window.devicePixelRatio || 1;
  switch (tier) {
    case "high":
      return {
        tier,
        dprMax: Math.min(dpr, 2),
        dprMin: 1,
        dprStart: Math.min(dpr, 1.75),
        curveSegments: 28,
        bevelSegments: 5,
        anisotropy: true,
        keys: true,
        props: 1,
        screenRes: 1600,
      };
    case "medium":
      return {
        tier,
        dprMax: Math.min(dpr, 1.5),
        dprMin: 0.85,
        dprStart: Math.min(dpr, 1.25),
        curveSegments: 18,
        bevelSegments: 3,
        anisotropy: false,
        keys: true,
        props: 0.7,
        screenRes: 1280,
      };
    default:
      return {
        tier,
        dprMax: Math.min(dpr, 1),
        dprMin: 0.6,
        dprStart: Math.min(dpr, 1),
        curveSegments: 10,
        bevelSegments: 1,
        anisotropy: false,
        keys: false,
        props: 0.45,
        screenRes: 960,
      };
  }
}

/**
 * Watches real frame durations while the canvas is rendering and nudges the
 * pixel ratio: down quickly when frames run long, back up slowly when there
 * is sustained headroom. Never runs while idle, so idle time is not counted.
 */
export class Governor {
  dpr: number;
  private acc = 0;
  private frames = 0;
  private good = 0;
  constructor(
    private q: QualitySettings,
    private apply: (dpr: number) => void,
  ) {
    this.dpr = q.dprStart;
  }

  /** dt in ms of a frame that actually rendered. */
  sample(dt: number) {
    if (dt > 250) return; // tab switch / breakpoint pause — ignore
    this.acc += dt;
    this.frames++;
    if (this.acc < 1200) return;
    const avg = this.acc / this.frames;
    this.acc = 0;
    this.frames = 0;

    if (avg > 24 && this.dpr > this.q.dprMin) {
      this.set(Math.max(this.q.dprMin, this.dpr - (avg > 34 ? 0.35 : 0.2)));
      this.good = 0;
    } else if (avg < 17.5) {
      this.good++;
      if (this.good >= 4 && this.dpr < this.q.dprMax) {
        this.set(Math.min(this.q.dprMax, this.dpr + 0.15));
        this.good = 0;
      }
    } else this.good = 0;
  }

  /** Ratio of average frame time to budget, for scenes that want to shed detail. */
  get stressed() {
    return this.dpr <= this.q.dprMin + 0.01;
  }

  private set(d: number) {
    this.dpr = Math.round(d * 100) / 100;
    this.apply(this.dpr);
  }
}
