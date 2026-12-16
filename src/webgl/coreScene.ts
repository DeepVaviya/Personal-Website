import * as THREE from "three";
import { stage, readAnchor } from "@/lib/stage";
import { rectToWorld, roundedRectShape, ease, clamp01, damp, type Materials } from "./assets";
import type { QualitySettings } from "./quality";

const DIST = 10;

interface Layer {
  group: THREE.Group;
  edge: THREE.LineBasicMaterial;
  color: THREE.Color;
  accents: THREE.MeshBasicMaterial[];
}

/**
 * Capabilities — a layered core. One plate per capability group (from
 * data.ts, top to bottom: Interface, Server, Data & AI, Craft) threaded on a
 * luminous spine. Scrolling separates the layers and turns the stack; the
 * focused group lifts out and lights its edge.
 */
export class CoreScene {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  private tilt = new THREE.Group();
  private stack = new THREE.Group();
  private layers: Layer[] = [];
  private spine: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>;
  private spineGlow: THREE.Sprite;
  private sm = { p: 0, focus: 0, px: 0, py: 0 };

  constructor(q: QualitySettings, mats: Materials, env: THREE.Texture, count: number) {
    this.scene.environment = env;
    this.camera.position.set(0, 0, DIST);
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(-3, 6, 5);
    const rim = new THREE.DirectionalLight(0x315bff, 2.8); // electric-blue rim
    rim.position.set(5, 1, -4);
    const under = new THREE.DirectionalLight(0xc9e5ff, 0.8); // ice under-light
    under.position.set(-2, -5, 2);
    this.scene.add(key, rim, under, this.tilt);
    this.tilt.add(this.stack);
    this.tilt.rotation.x = 0.52;

    // same order as the DOM list dots: electric, ice, soft electric, titanium
    const palette = [0x315bff, 0xc9e5ff, 0x7f9bff, 0xb8bec7];
    const plateMats = [
      mats.acrylic, // frosted acrylic interface layer
      mats.titanium,
      new THREE.MeshPhysicalMaterial({ color: 0x1a2040, metalness: 0.75, roughness: 0.28, clearcoat: 0.8, envMapIntensity: 1.1 }),
      mats.chrome,
    ];
    const seg = q.tier === "low" ? 4 : 8;

    const shape = roundedRectShape(2, 2, 0.24);
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.16, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const plateGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: Math.max(1, q.bevelSegments - 1),
      curveSegments: seg,
    });
    plateGeo.rotateX(-Math.PI / 2);
    plateGeo.translate(0, -0.06, 0);

    // edge outline points
    const outline = roundedRectShape(2.12, 2.12, 0.3).getPoints(seg * 2);
    const edgeGeo = new THREE.BufferGeometry().setFromPoints(outline.map((p) => new THREE.Vector3(p.x, 0.07, -p.y)));

    for (let k = 0; k < count; k++) {
      const group = new THREE.Group();
      group.add(new THREE.Mesh(plateGeo, plateMats[k % plateMats.length]));
      const color = new THREE.Color(palette[k % palette.length]);
      const edge = new THREE.LineBasicMaterial({ color: color.clone(), toneMapped: false, transparent: true });
      group.add(new THREE.LineLoop(edgeGeo, edge));
      const accents: THREE.MeshBasicMaterial[] = [];
      this.decorate(k, group, mats, color, accents);
      this.stack.add(group);
      this.layers.push({ group, edge, color, accents });
    }

    this.spine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 4.2, 12),
      new THREE.MeshBasicMaterial({ color: 0x4f74ff, toneMapped: false }),
    );
    this.stack.add(this.spine);
    this.spineGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: mats.glow, color: 0x315bff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.6 }),
    );
    this.spineGlow.scale.set(1.2, 4.6, 1);
    this.stack.add(this.spineGlow);
  }

  /** Each layer carries a small, specific motif. */
  private decorate(k: number, g: THREE.Group, mats: Materials, color: THREE.Color, accents: THREE.MeshBasicMaterial[]) {
    const accent = new THREE.MeshBasicMaterial({ color: color.clone(), toneMapped: false });
    accents.push(accent);
    if (k === 0) {
      // Interface — a 3×3 grid of tiles (components on a screen)
      const tile = new THREE.BoxGeometry(0.42, 0.025, 0.3);
      for (let i = 0; i < 9; i++) {
        const m = new THREE.Mesh(tile, i === 4 ? accent : mats.chrome);
        m.position.set(((i % 3) - 1) * 0.54, 0.09, (Math.floor(i / 3) - 1) * 0.44);
        if (i !== 4) g.add(m);
        else {
          m.scale.set(0.5, 1, 0.5);
          g.add(m);
        }
      }
    } else if (k === 1) {
      // Server — racks with lit slits
      const rack = new THREE.BoxGeometry(0.28, 0.22, 1.2);
      const slit = new THREE.BoxGeometry(0.2, 0.012, 0.012);
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 0.4;
        if (Math.abs(x) < 0.25) continue;
        const r = new THREE.Mesh(rack, mats.graphite);
        r.position.set(x, 0.18, 0);
        g.add(r);
        for (let j = 0; j < 3; j++) {
          const s = new THREE.Mesh(slit, accent);
          s.position.set(x, 0.18 + (j - 1) * 0.05, 0.61);
          g.add(s);
        }
      }
    } else if (k === 2) {
      // Data & AI — an orbit ring with nodes
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.018, 8, 64), accent);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.1;
      g.add(ring);
      const node = new THREE.SphereGeometry(0.06, 12, 8);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const m = new THREE.Mesh(node, mats.chrome);
        m.position.set(Math.cos(a) * 0.62, 0.1, Math.sin(a) * 0.62);
        g.add(m);
      }
    } else {
      // Craft — precise tooling: a row of turned pins
      const pin = new THREE.CylinderGeometry(0.06, 0.06, 0.24, 16);
      for (let i = 0; i < 5; i++) {
        const m = new THREE.Mesh(pin, i === 2 ? accent : mats.chrome);
        m.position.set((i - 2) * 0.32, 0.17, 0.55);
        g.add(m);
      }
    }
  }

  resize(w: number, h: number) {
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.8 ? 36 : 30;
    this.camera.updateProjectionMatrix();
  }

  update(time: number, dt: number, vw: number, vh: number) {
    const c = stage.caps;
    this.sm.p = damp(this.sm.p, c.p, 8, dt);
    this.sm.focus = damp(this.sm.focus, c.focus, 6, dt);
    this.sm.px = damp(this.sm.px, stage.pointer.x, 3, dt);
    this.sm.py = damp(this.sm.py, stage.pointer.y, 3, dt);

    const anchor = readAnchor("core");
    if (!anchor) return;
    const box = rectToWorld(anchor, this.camera, DIST, vw, vh);
    const sc = Math.min(box.w / 3.3, box.h / 3.9);
    this.tilt.position.set(box.x, box.y, 0);
    this.tilt.scale.setScalar(sc);
    this.tilt.rotation.x = 0.5 + this.sm.py * 0.08;

    const sep = THREE.MathUtils.lerp(0.16, 0.78, ease.inOutCubic(ease.smooth(0.02, 0.26, this.sm.p)));
    this.stack.rotation.y = -0.75 + this.sm.p * 1.5 + Math.sin(time * 0.25) * 0.06 + this.sm.px * 0.25;

    const n = this.layers.length;
    this.layers.forEach((L, k) => {
      const focus = clamp01(1 - Math.abs(this.sm.focus - k));
      const y = ((n - 1) / 2 - k) * sep + focus * 0.18 * (sep / 0.78);
      L.group.position.set(focus * 0.25, y, focus * 0.25);
      L.group.rotation.y = focus * 0.35 + (k - 1.5) * 0.04 * (sep / 0.78);
      const glow = 0.25 + focus * 0.95;
      L.edge.color.copy(L.color).multiplyScalar(glow);
      L.edge.opacity = 0.35 + focus * 0.65;
      L.accents.forEach((a) => a.color.copy(L.color).multiplyScalar(0.35 + focus * 0.9));
    });
    this.spine.scale.y = 0.4 + 0.6 * ease.smooth(0.02, 0.26, this.sm.p);
    this.spineGlow.material.opacity = 0.45 + 0.3 * Math.sin(time * 1.6);
    // the electric lighting sweeps around the core as it turns
    this.scene.environmentRotation.set(0, this.sm.p * 2.4 + time * 0.05, 0);
  }
}
