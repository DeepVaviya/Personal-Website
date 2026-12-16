import * as THREE from "three";
import { roundedRectShape, SCREEN_ASPECT, type Materials } from "./assets";
import type { QualitySettings } from "./quality";

/** Procedural laptop. Units: the chassis is 3.2 wide. */
export const LAPTOP = {
  w: 3.2,
  baseD: 2.1,
  baseT: 0.07,
  lidL: 2.0,
  lidT: 0.045,
  screenW: 2.94,
  get screenH() {
    return this.screenW / SCREEN_ASPECT;
  },
  bezelBottom: 0.2,
};

export interface Laptop {
  root: THREE.Group; // centred visual group (rotate this)
  lid: THREE.Group; // rotate .rotation.x = -angle to open
  screen: THREE.ShaderMaterial;
  screenLight: THREE.PointLight | null;
}

export function createScreenMaterial() {
  return new THREE.ShaderMaterial({
    toneMapped: false,
    uniforms: {
      tA: { value: null as THREE.Texture | null },
      tB: { value: null as THREE.Texture | null },
      uMix: { value: 0 },
      uPower: { value: 0 },
      uTime: { value: 0 },
      uTint: { value: new THREE.Color(0x8cebff) },
      uDir: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D tA; uniform sampler2D tB;
      uniform float uMix; uniform float uPower; uniform float uTime; uniform float uDir;
      uniform vec3 uTint;
      varying vec2 vUv;
      void main(){
        vec2 uv = vUv;
        // diagonal wipe with a luminous seam, travelling in scroll direction
        float d = uv.y * 0.82 + (1.0 - uv.x) * 0.18;
        float edge = mix(1.12, -0.12, uMix);
        float m = smoothstep(edge - 0.02, edge + 0.02, d);
        float seam = exp(-pow((d - edge) * 34.0, 2.0)) * step(0.002, uMix) * step(uMix, 0.998);
        // slight chromatic offset near the seam
        float off = seam * 0.006;
        vec3 a = vec3(texture2D(tA, uv + vec2(off, 0.0)).r, texture2D(tA, uv).g, texture2D(tA, uv - vec2(off, 0.0)).b);
        vec3 b = vec3(texture2D(tB, uv + vec2(off, 0.0)).r, texture2D(tB, uv).g, texture2D(tB, uv - vec2(off, 0.0)).b);
        vec3 col = mix(a, b, m);
        col += uTint * seam * 0.9;
        // power-on: a horizontal line that opens vertically
        float open = smoothstep(0.0, 1.0, uPower);
        float band = 1.0 - smoothstep(open * 0.52, open * 0.52 + 0.01, abs(uv.y - 0.5));
        float flash = exp(-pow((abs(uv.y - 0.5) - open * 0.5) * 60.0, 2.0)) * (1.0 - open) * step(0.001, uPower);
        col = col * band * mix(0.4, 1.0, open) + vec3(0.8, 0.95, 1.0) * flash;
        // display texture: faint scanlines + glass sheen
        col *= 0.965 + 0.035 * sin(uv.y * 1100.0);
        col += vec3(0.05) * smoothstep(0.35, 1.0, uv.x * 0.55 + uv.y * 0.75) * uPower;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

export function createLaptop(q: QualitySettings, mats: Materials): Laptop {
  const root = new THREE.Group();
  const body = new THREE.Group();
  // centre the open laptop's visual mass on the origin
  body.position.set(0, -0.82, 0.32);
  root.add(body);

  const seg = q.tier === "low" ? 4 : 8;
  // ── base ──────────────────────────────────────────────────────────────
  const bevel = 0.022;
  const baseGeo = new THREE.ExtrudeGeometry(roundedRectShape(LAPTOP.w, LAPTOP.baseD, 0.14), {
    depth: LAPTOP.baseT - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: Math.max(1, q.bevelSegments - 1),
    curveSegments: seg,
  });
  baseGeo.rotateX(-Math.PI / 2);
  const base = new THREE.Mesh(baseGeo, mats.aluminium);
  base.position.y = bevel;
  body.add(base);
  const top = LAPTOP.baseT + 0.001;

  // keyboard well
  const well = new THREE.Mesh(new THREE.PlaneGeometry(2.78, 1.02), mats.keys);
  well.rotation.x = -Math.PI / 2;
  well.position.set(0, top, -0.4);
  body.add(well);

  if (q.keys) {
    const rows = 6;
    const cols = 14;
    const pitch = 0.192;
    const keyGeo = new THREE.BoxGeometry(0.168, 0.016, 0.152);
    const keys = new THREE.InstancedMesh(keyGeo, mats.keys, rows * cols);
    const m = new THREE.Matrix4();
    let n = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const isSpace = r === rows - 1 && c > 3 && c < 10;
        if (isSpace && c !== 4) continue;
        const sx = isSpace ? 6 * pitch / 0.168 - 0.15 : 1;
        const x = (c - (cols - 1) / 2) * pitch + (isSpace ? 2.5 * pitch : 0);
        const z = -0.4 - ((rows - 1) / 2) * pitch * 0.82 + r * pitch * 0.82;
        m.compose(
          new THREE.Vector3(x, top + 0.009, z),
          new THREE.Quaternion(),
          new THREE.Vector3(sx, 1, r === 0 ? 0.55 : 1),
        );
        keys.setMatrixAt(n++, m);
      }
    }
    keys.count = n;
    body.add(keys);
  }

  // trackpad
  const pad = new THREE.Mesh(new THREE.ShapeGeometry(roundedRectShape(1.12, 0.66, 0.06), seg), mats.glass);
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(0, top + 0.0005, 0.6);
  body.add(pad);

  // hinge
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.5, seg * 2), mats.graphite);
  hinge.rotation.z = Math.PI / 2;
  hinge.position.set(0, top - 0.005, -LAPTOP.baseD / 2 + 0.03);
  body.add(hinge);

  // ── lid ───────────────────────────────────────────────────────────────
  const lid = new THREE.Group();
  lid.position.set(0, top + 0.004, -LAPTOP.baseD / 2 + 0.03);
  body.add(lid);

  const lidBevel = 0.016;
  const lidGeo = new THREE.ExtrudeGeometry(roundedRectShape(LAPTOP.w, LAPTOP.lidL, 0.14), {
    depth: LAPTOP.lidT - lidBevel * 2,
    bevelEnabled: true,
    bevelThickness: lidBevel,
    bevelSize: lidBevel,
    bevelSegments: Math.max(1, q.bevelSegments - 1),
    curveSegments: seg,
  });
  lidGeo.rotateX(-Math.PI / 2);
  lidGeo.translate(0, lidBevel, LAPTOP.lidL / 2);
  // closed: the shell lies on the deck, hinge at z = 0, extending toward the front
  const shell = new THREE.Mesh(lidGeo, mats.aluminium);
  lid.add(shell);

  // bezel (black glass) and display, on the inner face
  const bezel = new THREE.Mesh(
    new THREE.ShapeGeometry(roundedRectShape(LAPTOP.w - 0.05, LAPTOP.lidL - 0.05, 0.12), seg),
    mats.glass,
  );
  bezel.rotation.x = Math.PI / 2;
  bezel.position.set(0, -0.001, LAPTOP.lidL / 2);
  lid.add(bezel);

  const screen = createScreenMaterial();
  const display = new THREE.Mesh(new THREE.PlaneGeometry(LAPTOP.screenW, LAPTOP.screenH), screen);
  display.rotation.x = Math.PI / 2;
  display.position.set(0, -0.0025, LAPTOP.bezelBottom + LAPTOP.screenH / 2);
  lid.add(display);

  // camera dot
  const cam = new THREE.Mesh(new THREE.CircleGeometry(0.018, 12), new THREE.MeshBasicMaterial({ color: 0x1d2a33 }));
  cam.rotation.x = Math.PI / 2;
  cam.position.set(0, -0.003, LAPTOP.lidL - 0.06);
  lid.add(cam);

  // outer lid mark — a small chrome disc
  const mark = new THREE.Mesh(new THREE.CircleGeometry(0.11, 32), mats.chrome);
  mark.rotation.x = -Math.PI / 2;
  mark.position.set(0, LAPTOP.lidT + 0.002, LAPTOP.lidL / 2);
  lid.add(mark);

  let screenLight: THREE.PointLight | null = null;
  if (q.tier !== "low") {
    screenLight = new THREE.PointLight(0x8cebff, 0, 3.5, 2);
    screenLight.position.set(0, -0.6, LAPTOP.bezelBottom + LAPTOP.screenH / 2);
    lid.add(screenLight);
  }

  return { root, lid, screen, screenLight };
}
