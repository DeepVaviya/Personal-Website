import * as THREE from "three";
import type { QualitySettings } from "./quality";

/**
 * Environment props for each project — every one carries a reason:
 *  01 Vital Sense  — a clinical pulse trace (the product reads heart rate)
 *  02 Voice Trace  — an audio waveform (voice → ledger) that reacts to scroll
 *  03 Split It Out — a coin split into equal wedges + equal shares
 *  04 The Soul Art — gallery frames showing crops of the real site
 *  05 ERP Billing  — an industrial grid + inventory bars
 * Units are the work stage's (laptop is 3.2 wide, centred on the origin).
 * Light environments use normal blending (additive light vanishes on pearl);
 * only Voice Trace, on graphite, stays additive.
 */
export interface Prop {
  group: THREE.Group;
  update(w: number, t: number, local: number, vel: number): void;
  setImage?(tex: THREE.Texture): void;
}

const additive = (color: THREE.ColorRepresentation, opacity = 1) =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
const ink = (color: THREE.ColorRepresentation, opacity = 1) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false });

const eio = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/* 01 — pulse trace ------------------------------------------------------- */
function vital(q: QualitySettings): Prop {
  const group = new THREE.Group();
  const g = (p: number, c: number, w: number) => Math.exp(-Math.pow((p - c) / w, 2));
  const ecg = (p: number) =>
    0.12 * g(p, 0.12, 0.03) - 0.12 * g(p, 0.27, 0.008) + 1 * g(p, 0.3, 0.011) - 0.3 * g(p, 0.33, 0.01) + 0.22 * g(p, 0.56, 0.045);
  const pts: THREE.Vector3[] = [];
  const N = 320;
  for (let i = 0; i <= N; i++) {
    const x = -2.4 + (4.8 * i) / N;
    const ph = (((x + 2.4) * 0.4) % 1 + 1) % 1;
    pts.push(new THREE.Vector3(x, ecg(ph) * 0.42, 0));
  }
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { uHead: { value: 0 }, uAlpha: { value: 0 }, uColor: { value: new THREE.Color(0x0f9f68) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uHead; uniform float uAlpha; uniform vec3 uColor; varying vec2 vUv;
      void main(){
        float d = uHead - vUv.x;
        float trail = d > 0.0 ? exp(-d * 2.6) : 0.0;
        float head = exp(-d * d * 5000.0);
        float a = (0.14 + trail * 0.86 + head * 2.5) * uAlpha;
        // emerald ink on mint white; the head burns toward white-hot
        gl_FragColor = vec4(mix(uColor, vec3(0.75, 1.0, 0.88), clamp(head, 0.0, 1.0) * 0.6), clamp(a, 0.0, 1.0));
        #include <colorspace_fragment>
      }`,
  });
  const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), q.tier === "low" ? 300 : 700, 0.012, 5), mat);
  tube.position.set(0, 0.2, -2.3);
  group.add(tube);

  const ringMat = ink(0x0f9f68, 0);
  const rings = new THREE.Group();
  rings.add(new THREE.Mesh(new THREE.RingGeometry(0.33, 0.336, 96), ringMat));
  rings.add(new THREE.Mesh(new THREE.RingGeometry(0.42, 0.424, 96), ringMat));
  const ticks: number[] = [];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const r0 = i % 3 === 0 ? 0.46 : 0.475;
    ticks.push(Math.cos(a) * r0, Math.sin(a) * r0, 0, Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0);
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute("position", new THREE.Float32BufferAttribute(ticks, 3));
  const tickMat = new THREE.LineBasicMaterial({ color: 0x0f9f68, transparent: true, opacity: 0, toneMapped: false });
  rings.add(new THREE.LineSegments(tg, tickMat));
  rings.position.set(1.85, 1.05, -1.7);
  group.add(rings);

  return {
    group,
    update(w, t) {
      mat.uniforms.uHead.value = ((t * 0.16) % 1) * 1.3;
      mat.uniforms.uAlpha.value = w;
      ringMat.opacity = 0.7 * w;
      tickMat.opacity = 0.55 * w;
      rings.rotation.z = -t * 0.12;
      rings.scale.setScalar(0.85 + 0.15 * w);
      group.position.y = (1 - w) * -0.3;
    },
  };
}

/* 02 — audio waveform ---------------------------------------------------- */
function voice(q: QualitySettings): Prop {
  const group = new THREE.Group();
  const n = Math.round(72 * Math.max(0.55, q.props));
  const geo = new THREE.BoxGeometry(0.028, 1, 0.028);
  const mat = additive(0x9a83ff, 0);
  const bars = new THREE.InstancedMesh(geo, mat, n);
  group.add(bars);
  group.position.set(0, 0.22, -2.1);
  const m = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3(1, 1, 1);
  const qt = new THREE.Quaternion();
  let energy = 0;
  return {
    group,
    update(w, t, local, vel) {
      mat.opacity = 0.85 * w;
      energy += (Math.min(Math.abs(vel) * 0.012, 0.9) - energy) * 0.08;
      const amp = w * (0.28 + local * 0.55 + energy);
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        const x = -2.4 + u * 4.8;
        const env = Math.exp(-Math.pow((u - 0.5) * 2.4, 2));
        const h = 0.03 + amp * env * Math.abs(Math.sin(i * 0.55 + t * 3.1) * 0.6 + Math.sin(i * 0.21 - t * 1.7) * 0.4 + Math.sin(i * 1.3 + t * 5.2) * 0.15);
        p.set(x, 0, 0);
        s.set(1, h, 1);
        m.compose(p, qt, s);
        bars.setMatrixAt(i, m);
      }
      bars.instanceMatrix.needsUpdate = true;
    },
  };
}

/* 03 — split coin -------------------------------------------------------- */
function split(q: QualitySettings): Prop {
  const group = new THREE.Group();
  const mint = new THREE.MeshPhysicalMaterial({ color: 0x6fdcb5, metalness: 1, roughness: 0.2, envMapIntensity: 1.3 });
  const platinum = new THREE.MeshPhysicalMaterial({ color: 0xe3e6ea, metalness: 1, roughness: 0.16, envMapIntensity: 1.2 });
  const coin = new THREE.Group();
  const wedges: { mesh: THREE.Mesh; dir: THREE.Vector3 }[] = [];
  const k = 6;
  for (let i = 0; i < k; i++) {
    const a0 = (i / k) * Math.PI * 2;
    const geo = new THREE.CylinderGeometry(0.42, 0.42, 0.06, q.tier === "low" ? 6 : 12, 1, false, a0 + 0.012, (Math.PI * 2) / k - 0.024);
    const mesh = new THREE.Mesh(geo, i % 2 ? platinum : mint); // mint & platinum shares
    const mid = a0 + Math.PI / k;
    wedges.push({ mesh, dir: new THREE.Vector3(Math.sin(mid), 0, Math.cos(mid)) });
    coin.add(mesh);
  }
  coin.rotation.x = 1.15;
  coin.position.set(-1.95, 1.15, -1.2);
  group.add(coin);

  const shares = new THREE.Group();
  const cube = new THREE.BoxGeometry(0.12, 0.12, 0.12);
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Mesh(cube, mint);
    c.position.set(i * 0.26, 0, 0);
    shares.add(c);
  }
  shares.position.set(1.62, 1.42, -1.6);
  group.add(shares);

  return {
    group,
    update(w, t, local) {
      const e = eio(w);
      group.visible = w > 0.004;
      const sep = e * (0.08 + 0.12 * local + 0.03 * Math.sin(t * 1.1));
      wedges.forEach(({ mesh, dir }) => mesh.position.copy(dir).multiplyScalar(sep));
      coin.rotation.y = t * 0.25;
      coin.scale.setScalar(Math.max(e, 1e-4));
      shares.children.forEach((c, i) => {
        c.position.y = Math.sin(t * 1.4 + i * 0.9) * 0.05;
        c.rotation.set(t * 0.4 + i, t * 0.3, 0);
      });
      shares.scale.setScalar(Math.max(e, 1e-4));
    },
  };
}

/* 04 — gallery frames ---------------------------------------------------- */
function soul(): Prop {
  const group = new THREE.Group();
  const ivoryMetal = new THREE.MeshPhysicalMaterial({ color: 0xd9c19a, metalness: 1, roughness: 0.26, envMapIntensity: 1.2 }); // champagne frames
  const frames: { g: THREE.Group; mat: THREE.MeshBasicMaterial; base: THREE.Vector3; speed: number; crop: [number, number, number, number] }[] = [];
  const specs: [number, number, number, number, number, number, [number, number, number, number]][] = [
    // x, y, z, w, h, rotY, crop [repeatX, repeatY, offX, offY]
    [-2.05, 0.75, -1.8, 0.95, 0.62, 0.42, [0.42, 0.55, 0.05, 0.25]],
    [2.05, 0.5, -2.0, 0.66, 0.9, -0.38, [0.22, 0.6, 0.62, 0.1]],
    [0.95, 1.55, -2.7, 1.05, 0.5, -0.1, [0.6, 0.3, 0.2, 0.6]],
  ];
  const bar = new THREE.BoxGeometry(1, 1, 1);
  for (const [x, y, z, w, h, ry, crop] of specs) {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0xf0e2c4, toneMapped: false });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    g.add(plane);
    const t = 0.018;
    const edges: [number, number, number, number][] = [
      [0, h / 2 + t / 2, w + t * 2, t],
      [0, -h / 2 - t / 2, w + t * 2, t],
      [-w / 2 - t / 2, 0, t, h],
      [w / 2 + t / 2, 0, t, h],
    ];
    for (const [ex, ey, ew, eh] of edges) {
      const e = new THREE.Mesh(bar, ivoryMetal);
      e.position.set(ex, ey, 0.01);
      e.scale.set(ew, eh, 0.04);
      g.add(e);
    }
    g.position.set(x, y, z);
    g.rotation.y = ry;
    group.add(g);
    frames.push({ g, mat, base: new THREE.Vector3(x, y, z), speed: 0.4 + frames.length * 0.15, crop });
  }
  return {
    group,
    setImage(tex) {
      frames.forEach((f) => {
        const t = tex.clone(); // shares the uploaded source
        t.repeat.set(f.crop[0], f.crop[1]);
        t.offset.set(f.crop[2], f.crop[3]);
        t.needsUpdate = true;
        f.mat.map = t;
        f.mat.color.set(0xffffff);
        f.mat.needsUpdate = true;
      });
    },
    update(w, t, local) {
      const e = eio(w);
      group.visible = w > 0.004;
      frames.forEach((f, i) => {
        f.g.position.set(f.base.x * (0.7 + 0.3 * e), f.base.y + Math.sin(t * f.speed + i) * 0.05, f.base.z - (1 - e) * 1.5);
        f.g.scale.setScalar(Math.max(e, 1e-4));
        if (f.mat.map) {
          // slow editorial pan across the real screenshot
          f.mat.map.offset.x = f.crop[2] + Math.sin(t * 0.15 + i * 2) * 0.04 + local * 0.06;
        }
      });
    },
  };
}

/* 05 — industrial grid --------------------------------------------------- */
function erp(): Prop {
  const group = new THREE.Group();
  const lines: number[] = [];
  for (let x = -3; x <= 3.001; x += 0.3) lines.push(x, 0, -2.6, x, 0, 1.6);
  for (let z = -2.6; z <= 1.601; z += 0.3) lines.push(-3, 0, z, 3, 0, z);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(lines, 3));
  const gridMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { uAlpha: { value: 0 }, uColor: { value: new THREE.Color(0x315bff) }, uReach: { value: 0 } },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uAlpha; uniform vec3 uColor; uniform float uReach; varying vec3 vP;
      void main(){
        float d = length(vP.xz * vec2(0.42, 0.6));
        float a = smoothstep(uReach, uReach - 0.6, d) * uAlpha;
        gl_FragColor = vec4(uColor, a * 0.5);
        #include <colorspace_fragment>
      }`,
  });
  const grid = new THREE.LineSegments(geo, gridMat);
  grid.position.y = -0.86;
  group.add(grid);

  // satin silver bars, the tallest one in electric blue
  const blue = new THREE.MeshPhysicalMaterial({ color: 0x315bff, metalness: 0.6, roughness: 0.25, clearcoat: 1, envMapIntensity: 1.1 });
  const silver = new THREE.MeshPhysicalMaterial({ color: 0xd3d7dd, metalness: 1, roughness: 0.28, envMapIntensity: 1.1 });
  const box = new THREE.BoxGeometry(0.2, 1, 0.2);
  const bars: { m: THREE.Mesh; h: number }[] = [];
  const heights = [0.35, 0.6, 0.95, 0.5, 0.8, 1.2, 0.7, 1.0, 1.45];
  heights.forEach((h, i) => {
    const m = new THREE.Mesh(box, h > 1.1 || i === 4 ? blue : silver);
    m.position.set(-2.35 + (i % 3) * 0.28, 0, -1.35 - Math.floor(i / 3) * 0.32);
    group.add(m);
    bars.push({ m, h });
  });
  return {
    group,
    update(w, t, local) {
      group.visible = w > 0.004;
      gridMat.uniforms.uAlpha.value = w;
      gridMat.uniforms.uReach.value = 0.4 + w * 1.6;
      bars.forEach(({ m, h }, i) => {
        const e = eio(Math.min(1, Math.max(0, w * 1.4 - i * 0.04)));
        const hh = Math.max(1e-3, h * e * (0.9 + 0.1 * Math.sin(t + i) + local * 0.15));
        m.scale.y = hh;
        m.position.y = -0.86 + hh / 2;
        m.visible = e > 0.01;
      });
    },
  };
}

export function createProps(q: QualitySettings): Prop[] {
  return [vital(q), voice(q), split(q), soul(), erp()];
}
