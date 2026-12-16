import * as THREE from "three";
import type { QualitySettings } from "./quality";

/* ─── Procedural studio environments ─────────────────────────────────────────
 * Cycloramas built from soft-boxes and flags, pre-filtered with PMREM. They
 * are what gives the chrome and titanium their reflections — no HDR download.
 *  pearl    — bright daylight studio; dark flags and a slate horizon keep the
 *             liquid chrome readable, with an ice-blue strip highlight
 *  graphite — deep studio with violet and ice kickers (Voice Trace)
 *  espresso — warm dark studio with champagne kickers (The Soul Art)
 *  midnight — black room lit by electric-blue strips (Skills core)
 */
export type StudioMode = "pearl" | "graphite" | "espresso" | "midnight";
export function createStudioEnv(renderer: THREE.WebGLRenderer, mode: StudioMode = "pearl") {
  const scene = new THREE.Scene();
  const pearl = mode === "pearl";
  // pearl: a titanium-grey set (not white) — chrome on a pearl page needs mid
  // and dark reflections to read; the soft-boxes supply the bright highlights
  scene.background = new THREE.Color(pearl ? 0xa3a8b0 : mode === "midnight" ? 0x05060a : 0x060708);

  const room = new THREE.Mesh(
    new THREE.SphereGeometry(30, 32, 16),
    new THREE.MeshBasicMaterial({ color: pearl ? 0x9ea3ab : mode === "midnight" ? 0x07080c : 0x0b0c0f, side: THREE.BackSide }),
  );
  scene.add(room);

  const box = (w: number, h: number, color: number, power: number, pos: [number, number, number]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };

  if (pearl) {
    box(18, 3.2, 0xffffff, 4.5, [0, 12, 2]); // overhead soft-box
    box(4, 14, 0xffffff, 2.2, [-14, 2, 4]); // large key, left
    box(1.4, 14, 0xc9e5ff, 2.6, [14, 0, -3]); // ice-blue strip, right
    box(5, 20, 0x101216, 1, [-10, 4, -12]); // black card — the dark streak in the chrome
    box(4, 14, 0x17181c, 1, [10, -2, 10]); // card behind the camera (front faces)
    box(14, 2.4, 0x17181c, 1, [0, 8, -14]); // top-back card for crisp edges
    box(30, 2, 0x2a2d33, 1, [0, -3, -16]); // slate horizon line
    box(6, 0.8, 0x315bff, 1.2, [6, -6, -12]); // electric-blue kicker
    box(30, 30, 0x7d838d, 1, [0, -14, 0]); // titanium floor bounce
  } else if (mode === "midnight") {
    box(18, 3.2, 0xffffff, 3.6, [0, 12, 2]);
    box(1.6, 16, 0x315bff, 4.2, [-14, 1, 4]); // electric strips
    box(1.2, 14, 0x315bff, 3.2, [14, 0, -3]);
    box(10, 1, 0xc9e5ff, 2, [0, -6, -12]); // ice kicker
    box(30, 30, 0x0d0f14, 1, [0, -14, 0]);
  } else if (mode === "espresso") {
    box(18, 3.2, 0xfff4e4, 5, [0, 12, 2]);
    box(2.2, 16, 0xf3e2c4, 3, [-14, 1, 4]); // warm key strip
    box(1.6, 14, 0xd9b98a, 2.6, [14, 0, -3]); // champagne rim
    box(9, 1.2, 0xb8865a, 1.6, [6, -6, -12]); // amber kicker
    box(30, 30, 0x1b1815, 1, [0, -14, 0]);
  } else {
    box(18, 3.2, 0xffffff, 5.5, [0, 12, 2]);
    box(2.2, 16, 0xc9e5ff, 3.2, [-14, 1, 4]);
    box(1.6, 14, 0xc9e5ff, 2.4, [14, 0, -3]);
    box(9, 1.2, 0x9a83ff, 1.8, [6, -6, -12]); // violet kicker
    box(12, 6, 0xf3f0ea, 0.9, [0, 3, 16]);
    box(30, 30, 0x17181c, 1, [0, -14, 0]);
  }

  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0.035);
  pmrem.dispose();
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
  });
  return rt.texture;
}

/* ─── Brushed metal: generated streak texture ───────────────────────────── */
export function createBrushedTexture(size = 512) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.fillStyle = "#808080";
  g.fillRect(0, 0, size, size);
  // deterministic pseudo-random
  let s = 1337;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < size * 3; i++) {
    const y = rnd() * size;
    const l = 96 + rnd() * 70;
    g.fillStyle = `rgba(${l},${l},${l},${0.12 + rnd() * 0.22})`;
    g.fillRect(0, y, size, 0.6 + rnd() * 1.4);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/* ─── Soft radial sprite, used for cheap glows (no post-processing) ─────── */
export function createGlowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.25, "rgba(255,255,255,0.45)");
  grd.addColorStop(0.6, "rgba(255,255,255,0.08)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export interface Materials {
  titanium: THREE.MeshPhysicalMaterial;
  chrome: THREE.MeshPhysicalMaterial;
  graphite: THREE.MeshPhysicalMaterial;
  acrylic: THREE.MeshPhysicalMaterial;
  aluminium: THREE.MeshPhysicalMaterial;
  keys: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  brushed: THREE.Texture;
  glow: THREE.Texture;
}

export function createMaterials(q: QualitySettings): Materials {
  const brushed = createBrushedTexture(q.tier === "low" ? 256 : 512);
  brushed.repeat.set(1 / 48, 1 / 48);

  // satin titanium — brushed, soft highlights
  const titanium = new THREE.MeshPhysicalMaterial({
    color: 0xb0b6bf,
    metalness: 1,
    roughness: 0.3,
    roughnessMap: brushed,
    envMapIntensity: 1.1,
  });
  if (q.anisotropy) {
    titanium.anisotropy = 0.65;
    titanium.anisotropyRotation = 0;
  }

  // liquid chrome / polished mercury — near-mirror with a lacquer coat
  const chrome = new THREE.MeshPhysicalMaterial({
    color: 0xf5f7fa,
    metalness: 1,
    roughness: 0.035,
    // the lacquer pass is costly on phones and barely visible on a mirror
    clearcoat: q.tier === "high" ? 1 : 0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.25,
  });

  const graphite = new THREE.MeshPhysicalMaterial({
    color: 0x202227,
    metalness: 0.55,
    roughness: 0.4,
    clearcoat: q.tier === "low" ? 0 : 0.7,
    clearcoatRoughness: 0.25,
    envMapIntensity: 0.9,
  });

  // frosted, translucent acrylic with an ice tint (alpha, not transmission:
  // the canvas is transparent, so there is nothing behind it to refract)
  const acrylic = new THREE.MeshPhysicalMaterial({
    color: 0xdce9f7,
    metalness: 0,
    roughness: 0.3,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    transparent: true,
    opacity: 0.62,
    envMapIntensity: 1.1,
  });

  const lapBrushed = brushed.clone();
  lapBrushed.repeat.set(1.2, 1.2);
  // silver laptop shell
  const aluminium = new THREE.MeshPhysicalMaterial({
    color: 0xd3d7dd,
    metalness: 1,
    roughness: 0.3,
    roughnessMap: lapBrushed,
    envMapIntensity: 1.05,
  });
  if (q.anisotropy) aluminium.anisotropy = 0.5;

  const keys = new THREE.MeshStandardMaterial({ color: 0x1d1f23, metalness: 0.2, roughness: 0.55 });

  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x050608,
    metalness: 0.2,
    roughness: 0.08,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.2,
  });

  return { titanium, chrome, graphite, acrylic, aluminium, keys, glass, brushed, glow: createGlowTexture() };
}

/* ─── Images ────────────────────────────────────────────────────────────── */
const imageCache = new Map<string, Promise<HTMLImageElement>>();
export function loadImage(src: string) {
  let p = imageCache.get(src);
  if (!p) {
    p = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`image ${src}`));
      img.src = src;
    });
    imageCache.set(src, p);
  }
  return p;
}

/* ─── Laptop screen composer ────────────────────────────────────────────────
 * Screenshots are wide desktop captures. Instead of stretching them onto a
 * 16:9 panel, compose a browser frame: tab bar with the real domain, the
 * screenshot fitted by *contain* (exact aspect ratio), and a status strip.
 */
export interface ScreenInfo {
  title: string;
  kind: string;
  url: string;
  color: string;
}

export const SCREEN_ASPECT = 16 / 9;

export function composeScreen(
  canvas: HTMLCanvasElement,
  info: ScreenInfo,
  img: HTMLImageElement | null,
  width: number,
) {
  const W = width;
  const H = Math.round(W / SCREEN_ASPECT);
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d")!;
  const u = W / 1600; // scale unit

  g.fillStyle = "#0b0c0e";
  g.fillRect(0, 0, W, H);

  // browser bar
  const barH = Math.round(44 * u);
  g.fillStyle = "#16181b";
  g.fillRect(0, 0, W, barH);
  ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => {
    g.beginPath();
    g.fillStyle = c;
    g.globalAlpha = 0.85;
    g.arc((26 + i * 22) * u, barH / 2, 6.5 * u, 0, Math.PI * 2);
    g.fill();
  });
  g.globalAlpha = 1;
  const pillW = 520 * u;
  const pillX = (W - pillW) / 2;
  g.fillStyle = "#0d0e10";
  roundRect(g, pillX, 9 * u, pillW, barH - 18 * u, 8 * u);
  g.fill();
  g.fillStyle = "#a4a6aa";
  g.font = `${Math.round(15 * u)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(info.url, W / 2, barH / 2 + 1 * u);

  // status strip
  const stripH = Math.round(40 * u);
  const areaY = barH;
  const areaH = H - barH - stripH;

  if (img) {
    const s = Math.min(W / img.naturalWidth, areaH / img.naturalHeight);
    const w = img.naturalWidth * s;
    const h = img.naturalHeight * s;
    // soft ambient fill from the image itself (drawn tiny, then upscaled)
    g.save();
    g.globalAlpha = 0.35;
    g.imageSmoothingQuality = "low";
    g.drawImage(img, 0, img.naturalHeight * 0.8, img.naturalWidth, img.naturalHeight * 0.2, 0, areaY, W, areaH);
    g.restore();
    g.fillStyle = "rgba(8,9,11,0.72)";
    g.fillRect(0, areaY, W, areaH);
    g.imageSmoothingQuality = "high";
    g.drawImage(img, (W - w) / 2, areaY, w, h);
  } else {
    // loading state: title card in the project colour
    g.fillStyle = info.color;
    g.globalAlpha = 0.12;
    g.fillRect(0, areaY, W, areaH);
    g.globalAlpha = 1;
    g.fillStyle = "#f4f3ee";
    g.textAlign = "center";
    g.font = `500 ${Math.round(64 * u)}px system-ui, sans-serif`;
    g.fillText(info.title, W / 2, areaY + areaH / 2);
  }

  // status strip
  g.fillStyle = "#101114";
  g.fillRect(0, H - stripH, W, stripH);
  g.fillStyle = info.color;
  g.beginPath();
  g.arc(24 * u, H - stripH / 2, 5 * u, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#a4a6aa";
  g.textAlign = "left";
  g.font = `${Math.round(14 * u)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  g.fillText(`${info.title.toUpperCase()}  ·  ${info.kind.toUpperCase()}`, 40 * u, H - stripH / 2 + 1 * u);
  g.textAlign = "right";
  g.fillText("DEEP VAVIYA — SELECTED WORK", W - 24 * u, H - stripH / 2 + 1 * u);
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/* ─── Screen-box → world mapping ────────────────────────────────────────────
 * For a camera at (0,0,dist) looking down -z, map a DOM rect (CSS px, relative
 * to the canvas, which covers the viewport from the top) to a world-space box
 * on the z = 0 plane.
 */
export function rectToWorld(
  r: { left: number; top: number; width: number; height: number },
  cam: THREE.PerspectiveCamera,
  dist: number,
  vw: number,
  vh: number,
) {
  const visH = 2 * dist * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
  const visW = visH * (vw / vh);
  return {
    x: ((r.left + r.width / 2) / vw - 0.5) * visW,
    y: -((r.top + r.height / 2) / vh - 0.5) * visH,
    w: (r.width / vw) * visW,
    h: (r.height / vh) * visH,
    unit: visH / vh, // world units per CSS px
  };
}

/** Rounded rectangle THREE.Shape centred on the origin. */
export function roundedRectShape(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export const ease = {
  outExpo: (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inOutCubic: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outCubic: (t: number) => 1 - Math.pow(1 - t, 3),
  smooth: (a: number, b: number, t: number) => {
    const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return x * x * (3 - 2 * x);
  },
};

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Frame-rate independent exponential damping. */
export const damp = (a: number, b: number, lambda: number, dt: number) => a + (b - a) * (1 - Math.exp(-lambda * dt));
