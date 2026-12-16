import * as THREE from "three";
import { gsap } from "gsap";
import { stage } from "@/lib/stage";
import { projects } from "@/lib/data";
import { capabilities } from "@/lib/data";
import { detectTier, settingsFor, Governor } from "./quality";
import { createStudioEnv, createMaterials } from "./assets";
import { MonogramScene } from "./monogramScene";
import { WorkScene, type ProjectLite } from "./workScene";
import { CoreScene } from "./coreScene";

export interface Engine {
  tier: string;
  dispose(): void;
}

const domainOf = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

/**
 * One renderer, one canvas, one loop (gsap.ticker — shared with Lenis and
 * ScrollTrigger). Scenes render only while their section is near the
 * viewport; when nothing is visible the loop does no GPU work at all.
 */
export async function createEngine(canvas: HTMLCanvasElement, onLost: () => void): Promise<Engine> {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
    stencil: false,
  });
  const gl = renderer.getContext();
  const q = settingsFor(detectTier(gl));
  if (q.tier === "low") renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.autoClear = false;
  document.documentElement.dataset.gl = q.tier;

  let vw = canvas.clientWidth || window.innerWidth;
  let vh = canvas.clientHeight || window.innerHeight;
  const governor = new Governor(q, (dpr) => {
    renderer.setPixelRatio(dpr);
    renderer.setSize(vw, vh, false);
  });
  renderer.setPixelRatio(governor.dpr);
  renderer.setSize(vw, vh, false);

  // Liquid Titanium studios: pearl daylight for most chapters, graphite for
  // Voice Trace, midnight with electric-blue strips for the Skills core
  const envPearl = createStudioEnv(renderer, "pearl");
  const mats = createMaterials(q);

  // The monogram is needed for the opening — build it first.
  const mono = new MonogramScene(q, mats, envPearl);
  let envGraphite: THREE.Texture | null = null;
  let envEspresso: THREE.Texture | null = null;
  let envMidnight: THREE.Texture | null = null;
  let work: WorkScene | null = null;
  let core: CoreScene | null = null;
  const resizeAll = () => {
    mono.resize(vw, vh);
    work?.resize(vw, vh);
    core?.resize(vw, vh);
  };
  resizeAll();

  // Compile shaders for the first scene so the intro doesn't hitch.
  const compile = (s: THREE.Scene, c: THREE.Camera) => renderer.compileAsync(s, c).catch(() => renderer.compile(s, c));
  await compile(mono.scene, mono.camera);

  // Build the rest only after the opening has played (never during the
  // assembly), one small step per idle slot so no single frame stalls.
  // Safari has no requestIdleCallback, hence the short timeout fallback.
  const idle = (fn: () => void) =>
    typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(fn, { timeout: 500 }) : setTimeout(fn, 80);
  let disposed = false;
  const lite: ProjectLite[] = projects.map((p) => ({
    title: p.title,
    kind: p.kind,
    url: domainOf(p.liveUrl ?? p.githubUrl),
    color: p.look.color,
    glow: p.look.glow,
    dark: !!p.look.dark,
    studio: p.look.dark === "graphite" ? 1 : p.look.dark === "espresso" ? 2 : 0,
    src: p.screen.src,
    small: p.screen.small,
  }));
  const steps: (() => void)[] = [
    () => (envGraphite = createStudioEnv(renderer, "graphite")),
    () => (envEspresso = createStudioEnv(renderer, "espresso")),
    () => (envMidnight = createStudioEnv(renderer, "midnight")),
    () => {
      work = new WorkScene(renderer, q, mats, envPearl, [envGraphite!, envEspresso!], lite);
      resizeAll();
    },
    () => void compile((work as WorkScene).scene, (work as WorkScene).camera),
    () => {
      core = new CoreScene(q, mats, envMidnight!, capabilities.length);
      resizeAll();
    },
    () => void compile((core as CoreScene).scene, (core as CoreScene).camera),
  ];
  const runStep = () => {
    if (disposed) return;
    const step = steps.shift();
    if (!step) return;
    step();
    idle(runStep);
  };
  let building = false;
  const bootAt = performance.now();
  const maybeBuild = (now: number) => {
    if (building) return;
    // after the assembly, as soon as the visitor scrolls on, or after 6s at worst
    if (stage.intro.assemble >= 0.999 || window.scrollY > vh * 0.5 || now - bootAt > 6000) {
      building = true;
      idle(runStep);
    }
  };

  // ── resize: observe the canvas (CSS sizes it to the large viewport, so
  // mobile address-bar show/hide doesn't trigger a resize) ───────────────
  const ro = new ResizeObserver(() => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h || (w === vw && h === vh)) return;
    vw = w;
    vh = h;
    renderer.setSize(vw, vh, false);
    resizeAll();
  });
  ro.observe(canvas);

  // ── pointer (fine pointers only) ─────────────────────────────────────
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const onPointer = (e: PointerEvent) => {
    stage.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    stage.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
  };
  if (fine) window.addEventListener("pointermove", onPointer, { passive: true });

  // ── loop ───────────────────────────────────────────────────────────────
  let cleared = true;
  let prefetched = false;
  let last = performance.now();
  const tick = (time: number) => {
    const now = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000);
    const frameMs = now - last;
    last = now;
    if (document.hidden) return;
    maybeBuild(now);

    // start streaming the first screenshots shortly before the showcase
    if (work && stage.work.prefetch && !prefetched) {
      prefetched = true;
      (work as WorkScene).ensure(0);
      (work as WorkScene).ensure(1);
    }

    const v = stage.vis;
    const showMono = v.mono > 0;
    const showWork = v.work > 0 && !!work;
    const showCore = v.caps > 0 && !!core;
    if (!showMono && !showWork && !showCore) {
      if (!cleared) {
        renderer.clear();
        cleared = true;
      }
      return;
    }
    cleared = false;
    renderer.clear();
    if (showMono) {
      mono.update(time, dt, vw, vh);
      renderer.render(mono.scene, mono.camera);
      mono.restoreMaterials();
    }
    if (showWork && work) {
      renderer.clearDepth();
      work.update(time, dt, vw, vh);
      renderer.render(work.scene, work.camera);
    }
    if (showCore && core) {
      renderer.clearDepth();
      core.update(time, dt, vw, vh);
      renderer.render(core.scene, core.camera);
    }
    governor.sample(frameMs);
  };
  gsap.ticker.add(tick);

  // Resume timing cleanly after a hidden tab (no giant dt jump).
  const onVis = () => {
    last = performance.now();
  };
  document.addEventListener("visibilitychange", onVis);

  const onContextLost = (e: Event) => {
    e.preventDefault();
    gsap.ticker.remove(tick);
    onLost();
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  return {
    tier: q.tier,
    dispose() {
      disposed = true;
      gsap.ticker.remove(tick);
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVis);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      const seen = new Set<unknown>();
      const free = (s: THREE.Scene) =>
        s.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.geometry && !seen.has(m.geometry)) {
            seen.add(m.geometry);
            m.geometry.dispose();
          }
          const mat = m.material as THREE.Material | THREE.Material[] | undefined;
          (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((mm) => {
            if (seen.has(mm)) return;
            seen.add(mm);
            const uniforms = (mm as THREE.ShaderMaterial).uniforms ?? {};
            [...Object.values(mm), ...Object.values(uniforms).map((u) => u.value)].forEach((v) => {
              if (v instanceof THREE.Texture && !seen.has(v)) {
                seen.add(v);
                v.dispose();
              }
            });
            mm.dispose();
          });
        });
      free(mono.scene);
      if (work) free((work as WorkScene).scene);
      if (core) free((core as CoreScene).scene);
      envPearl.dispose();
      envGraphite?.dispose();
      envEspresso?.dispose();
      envMidnight?.dispose();
      renderer.dispose();
    },
  };
}
