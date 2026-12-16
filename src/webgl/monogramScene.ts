import * as THREE from "three";
import { pieces as pieceDefs, core, MARK, type Contour } from "@/lib/monogram";
import { stage, readAnchor } from "@/lib/stage";
import { ease, clamp01, damp, rectToWorld, type Materials } from "./assets";
import type { QualitySettings } from "./quality";

const CAM_DIST = 10;

interface Pose {
  p: THREE.Vector3;
  r: THREE.Euler;
}
interface Piece {
  obj: THREE.Object3D;
  base: Pose; // assembled, in mark units
  explode: Pose; // offset when separated (added to base)
  frag: Pose; // scattered intro fragment
  frame: { u: number; v: number; depth: number; spin: number; scale: number }; // slot around the portrait
  delay: number;
  q: THREE.Quaternion;
}

function contourToPath(path: THREE.Path, c: Contour) {
  for (const op of c) {
    if (op[0] === "M") path.moveTo(op[1], op[2]);
    else if (op[0] === "L") path.lineTo(op[1], op[2]);
    else if (op[0] === "A") path.absarc(op[1], op[2], op[3], op[4], op[5], op[6]);
  }
}

// deterministic random for fragment poses
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

const tmpV = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();
const tmpQ = new THREE.Quaternion();
const tmpQ2 = new THREE.Quaternion();
const tmpE = new THREE.Euler();

/**
 * The DV sculpture. One instance serves the opening, the hero choreography,
 * the portrait frame in About and the reassembly finale in Contact.
 */
export class MonogramScene {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 1, 0.05, 80);
  private rig = new THREE.Object3D(); // hero placement, used only for its matrix
  private pieces: Piece[] = [];
  private glows: { sprite: THREE.Sprite; base: number; kind: "core" | "detail" }[] = [];
  private emissive: { mat: THREE.MeshBasicMaterial; color: THREE.Color; base: number }[] = [];
  private beam: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private beamLight = new THREE.PointLight(0xc9e5ff, 0, 12, 1.6);
  private key = new THREE.DirectionalLight(0xffffff, 2.2);
  private rim = new THREE.DirectionalLight(0xc9e5ff, 1.4);
  private fill = new THREE.DirectionalLight(0x315bff, 0.4);
  private shadow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private envBase = 1;
  private smooth = { px: 0, py: 0, finale: 0 };

  constructor(
    private q: QualitySettings,
    private mats: Materials,
    env: THREE.Texture,
  ) {
    this.scene.environment = env;
    this.camera.position.set(0, 0, CAM_DIST);
    this.key.position.set(-4, 5, 6);
    this.rim.position.set(6, 2, -4);
    this.fill.position.set(-5, -3, 2);
    this.scene.add(this.key, this.rim, this.fill, this.beamLight);

    this.build();
    this.beam = this.buildBeam();
    this.scene.add(this.beam);

    // soft studio contact shadow under the sculpture (pearl floor)
    this.shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: mats.glow, color: 0x17181c, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
    );
    this.shadow.renderOrder = -1;
    this.scene.add(this.shadow);
  }

  /** The back plate is frosted acrylic; the rest is chrome and satin titanium. */
  private matFor(name: "titanium" | "chrome" | "graphite") {
    return name === "graphite" ? this.mats.acrylic : this.mats[name];
  }

  private build() {
    const r = rng(7);
    const { curveSegments, bevelSegments } = this.q;
    const glowMat = (hex: number, opacity: number) =>
      new THREE.SpriteMaterial({
        map: this.mats.glow,
        color: hex,
        transparent: true,
        opacity,
        depthWrite: false,
        // normal blending: additive light disappears on a pearl background
        blending: THREE.NormalBlending,
      });

    // Extruded mechanical pieces
    const explodeMap: Record<string, [number, number, number, number, number, number]> = {
      stem: [-34, 4, -18, 0, -0.5, 0.05],
      bowl: [-8, -2, 34, 0.12, 0.42, 0],
      vHeavy: [30, 10, 62, -0.1, -0.3, 0.12],
      vHair: [52, -8, 22, 0, 0.5, -0.1],
      plate: [-6, 0, -56, 0.2, 0.2, 0],
    };
    const frameMap: Record<string, [number, number, number, number, number]> = {
      // u, v (portrait rect space, 0..1 with overflow), depth, spin, scale
      stem: [-0.16, 0.42, 0.6, 0.2, 0.72],
      bowl: [1.1, 0.12, 1.2, -0.35, 0.8],
      vHeavy: [-0.12, 1.02, 1.6, 0.4, 0.85],
      vHair: [1.16, 0.72, 0.4, 0.25, 0.9],
      plate: [0.86, -0.08, -0.6, -0.2, 0.7],
    };

    for (const def of pieceDefs) {
      const shape = new THREE.Shape();
      contourToPath(shape, def.outer);
      for (const h of def.holes ?? []) {
        const p = new THREE.Path();
        contourToPath(p, h);
        shape.holes.push(p);
      }
      const bevel = Math.min(1.6, def.depth * 0.16);
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: def.depth - bevel * 2,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel * 0.85,
        bevelSegments,
        curveSegments,
      });
      // centre the piece's depth on its z, keep x/y in mark space around the mark centre
      geo.translate(-MARK.cx, -MARK.cy, -(def.depth - bevel * 2) / 2);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, this.matFor(def.material));
      const e = explodeMap[def.id];
      const f = frameMap[def.id];
      this.addPiece(mesh, [0, 0, def.z], e, f, r);
    }

    // Luminous internals ------------------------------------------------------
    const ice = new THREE.Color(0x5b7dff); // luminous arc and rivet tips
    const violet = new THREE.Color(0x315bff); // electric core bar

    const arcPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const a = core.arc.from + ((core.arc.to - core.arc.from) * i) / 48;
      arcPts.push(new THREE.Vector3(core.arc.cx + core.arc.r * Math.cos(a) - MARK.cx, core.arc.cy + core.arc.r * Math.sin(a) - MARK.cy, 0));
    }
    const arcMat = new THREE.MeshBasicMaterial({ color: ice.clone(), toneMapped: false });
    const arc = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts), 64, 1.5, this.q.tier === "low" ? 6 : 10, false),
      arcMat,
    );
    this.emissive.push({ mat: arcMat, color: ice.clone(), base: 0.15 });
    const arcGroup = new THREE.Group();
    arcGroup.add(arc);
    const arcGlow = new THREE.Sprite(glowMat(0x9fc3ff, 0));
    arcGlow.position.set(core.arc.cx + core.arc.r - MARK.cx, 0, 2);
    arcGlow.scale.set(60, 90, 1);
    arcGroup.add(arcGlow);
    this.glows.push({ sprite: arcGlow, base: 0, kind: "core" });
    this.addPiece(arcGroup, [0, 0, 0], [-4, 0, 14, 0, 0.6, 0], [1.08, 0.94, 1.0, 0.6, 0.7], r);

    const barMat = new THREE.MeshBasicMaterial({ color: violet.clone(), toneMapped: false });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(3.4, core.bar.y1 - core.bar.y0, 3.4), barMat);
    bar.position.set(core.bar.x - MARK.cx, (core.bar.y0 + core.bar.y1) / 2 - MARK.cy, 0);
    this.emissive.push({ mat: barMat, color: violet.clone(), base: 0.55 });
    const barGroup = new THREE.Group();
    barGroup.add(bar);
    const barGlow = new THREE.Sprite(glowMat(0x7f9bff, 0));
    barGlow.position.copy(bar.position).setZ(7);
    barGlow.scale.set(22, 70, 1);
    barGroup.add(barGlow);
    this.glows.push({ sprite: barGlow, base: 0.35, kind: "detail" });
    this.addPiece(barGroup, [0, 0, 0], [-24, 0, 6, 0, 0, 0.2], [-0.2, 0.12, 0.2, -0.4, 0.8], r);

    const spine = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.1, core.spine.x1 - core.spine.x0, this.q.tier === "low" ? 8 : 16),
      this.mats.chrome,
    );
    spine.rotation.z = Math.PI / 2;
    spine.position.set((core.spine.x0 + core.spine.x1) / 2 - MARK.cx, core.spine.y - MARK.cy, 0);
    const spineGroup = new THREE.Group();
    spineGroup.add(spine);
    this.addPiece(spineGroup, [0, 0, 0], [0, -6, 4, 0, 0, 0.25], [0.5, 1.1, 0.8, 0.1, 0.55], r);

    // rivets with illuminated tips
    const rivetGroup = new THREE.Group();
    const rivetGeo = new THREE.CylinderGeometry(2.4, 2.4, 2.4, this.q.tier === "low" ? 10 : 20);
    rivetGeo.rotateX(Math.PI / 2);
    const tipMat = new THREE.MeshBasicMaterial({ color: ice.clone(), toneMapped: false });
    this.emissive.push({ mat: tipMat, color: ice.clone(), base: 0.9 });
    const tipGeo = new THREE.CircleGeometry(0.9, 12);
    for (const [x, y] of core.rivets) {
      const rv = new THREE.Mesh(rivetGeo, this.mats.chrome);
      rv.position.set(x - MARK.cx, y - MARK.cy, 7.4);
      rivetGroup.add(rv);
      const tip = new THREE.Mesh(tipGeo, tipMat);
      tip.position.set(x - MARK.cx, y - MARK.cy, 8.7);
      rivetGroup.add(tip);
      const g = new THREE.Sprite(glowMat(0x9fc3ff, 0));
      g.position.set(x - MARK.cx, y - MARK.cy, 9);
      g.scale.set(9, 9, 1);
      rivetGroup.add(g);
      this.glows.push({ sprite: g, base: 0.5, kind: "detail" });
    }
    this.addPiece(rivetGroup, [0, 0, 0], [0, 0, 40, 0, 0, 0], [1.12, 0.32, 1.4, 0.3, 0.6], r);
  }

  private addPiece(
    obj: THREE.Object3D,
    base: [number, number, number],
    e: [number, number, number, number, number, number],
    f: [number, number, number, number, number],
    r: () => number,
  ) {
    // recentre on the piece's own centroid so explode / frame rotations pivot naturally
    const c = new THREE.Vector3();
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry.computeBoundingBox();
      mesh.geometry.boundingBox!.getCenter(c);
      mesh.geometry.translate(-c.x, -c.y, -c.z);
    } else {
      const box = new THREE.Box3();
      obj.children.forEach((ch) => {
        if ((ch as THREE.Mesh).isMesh && !(ch as THREE.Sprite).isSprite) box.expandByObject(ch);
      });
      box.getCenter(c);
      obj.children.forEach((ch) => ch.position.sub(c));
    }
    c.x += base[0];
    c.y += base[1];
    c.z += base[2];
    const dir = new THREE.Vector3(r() - 0.5, r() - 0.5, r() * 0.6 + 0.2).normalize();
    const dist = 90 + r() * 70;
    this.pieces.push({
      obj,
      base: { p: c, r: new THREE.Euler() },
      explode: { p: new THREE.Vector3(e[0], e[1], e[2]), r: new THREE.Euler(e[3], e[4], e[5]) },
      frag: {
        p: dir.multiplyScalar(dist),
        r: new THREE.Euler((r() - 0.5) * 5, (r() - 0.5) * 5, (r() - 0.5) * 3),
      },
      frame: { u: f[0], v: f[1], depth: f[2], spin: f[3], scale: f[4] },
      delay: this.pieces.length * 0.045 + r() * 0.08,
      q: new THREE.Quaternion(),
    });
    this.scene.add(obj);
  }

  /** Thin electric-blue light blade with an ice halo that sweeps across the fragments in the intro. */
  private buildBeam() {
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      uniforms: { uP: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uP; varying vec2 vUv;
        void main(){
          float x = vUv.x - (uP * 1.6 - 0.3) - (vUv.y - 0.5) * 0.35;
          float core = exp(-x * x * 9000.0);
          float halo = exp(-x * x * 160.0) * 0.35;
          float fadeY = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.75, vUv.y);
          float life = smoothstep(0.0, 0.08, uP) * smoothstep(1.0, 0.85, uP);
          vec3 col = mix(vec3(0.79, 0.9, 1.0), vec3(0.19, 0.36, 1.0), clamp(core * 1.4, 0.0, 1.0));
          gl_FragColor = vec4(col, clamp(core + halo, 0.0, 1.0) * fadeY * life);
        }`,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    m.renderOrder = 10;
    m.frustumCulled = false;
    return m;
  }

  resize(w: number, h: number) {
    this.camera.aspect = w / h;
    // portrait screens get a wider lens so the sculpture keeps breathing room
    this.camera.fov = w / h < 0.8 ? 38 : 30;
    this.camera.updateProjectionMatrix();
  }

  update(time: number, dt: number, vw: number, vh: number) {
    const s = stage;
    const m = s.mono;
    const finaleMode = s.monoMode === "finale";

    this.smooth.px = damp(this.smooth.px, s.pointer.x, 3, dt);
    this.smooth.py = damp(this.smooth.py, s.pointer.y, 3, dt);
    this.smooth.finale = damp(this.smooth.finale, s.finale.p, 8, dt);

    const anchor = readAnchor(finaleMode ? "finale" : "hero");
    const portrait = !finaleMode && m.frame > 0.001 ? readAnchor("portrait") : null;

    // ── camera: dolly between the layers (hero 45-70%) ────────────────────
    const dolly = finaleMode ? 0 : ease.inOutCubic(clamp01(m.dolly));
    const box = anchor ? rectToWorld(anchor, this.camera, CAM_DIST, vw, vh) : { x: 0, y: 0, w: 4, h: 3, unit: 0.01 };
    const unitScale = Math.min(box.w / MARK.width, box.h / MARK.height) * 0.92;

    this.camera.position.set(
      box.x * dolly * 0.85 + Math.sin(dolly * Math.PI) * 0.9,
      box.y * dolly * 0.85 + Math.sin(dolly * Math.PI) * 0.25,
      CAM_DIST - dolly * (CAM_DIST - 0.9),
    );
    tmpV.set(box.x * dolly, box.y * dolly, -dolly * 1.5);
    this.camera.lookAt(tmpV);

    // ── rig (hero placement) ─────────────────────────────────────────────
    const idle = Math.sin(time * 0.7) * 0.04;
    const intro = clamp01(s.intro.assemble);
    const yawIntro = (1 - ease.outCubic(intro)) * -0.9;
    // while separated, slide right so the hero copy on the left stays clear
    const side = vw > vh ? ease.inOutCubic(clamp01(m.explode)) * (1 - ease.inOutCubic(clamp01(m.frame))) * box.w * 0.16 : 0;
    this.rig.position.set(box.x + side, box.y + idle * box.h * 0.15, 0);
    this.rig.rotation.set(
      -0.08 + this.smooth.py * 0.12 + Math.sin(time * 0.5) * 0.015,
      -0.32 + m.rot + yawIntro + this.smooth.px * 0.22 + Math.sin(time * 0.35) * 0.04,
      0,
    );
    if (finaleMode) {
      const f = ease.outCubic(this.smooth.finale);
      this.rig.rotation.y = -0.3 + (1 - f) * 1.4 + this.smooth.px * 0.25 + Math.sin(time * 0.4) * 0.08;
      this.rig.rotation.x = -0.06 + this.smooth.py * 0.12;
    }
    this.rig.scale.setScalar(unitScale);
    this.rig.updateMatrixWorld(true);

    const explode = finaleMode ? 1 - ease.inOutCubic(clamp01(this.smooth.finale)) : ease.inOutCubic(clamp01(m.explode));
    const explodeAmt = finaleMode ? explode * 1.6 : explode;
    const frame = finaleMode ? 0 : ease.inOutCubic(clamp01(m.frame));
    const leave = finaleMode ? 0 : ease.inOutCubic(clamp01(m.leave));

    // liquid reflections: the studio turns with scroll and drifts with time
    const flow = (finaleMode ? 0.5 + this.smooth.finale * 0.6 : clamp01(m.light) + explode * 0.4 + frame * 0.5) * 1.6;
    this.scene.environmentRotation.set(0, flow + time * 0.035 + this.smooth.px * 0.25, 0);

    const pbox = portrait ? rectToWorld(portrait, this.camera, CAM_DIST, vw, vh) : null;
    const pH = portrait ? portrait.height * (pbox?.unit ?? 0) : 0;

    for (let i = 0; i < this.pieces.length; i++) {
      const pc = this.pieces[i];
      // local pose: base + explode
      tmpV.copy(pc.base.p).addScaledVector(pc.explode.p, explodeAmt);
      tmpE.set(pc.explode.r.x * explodeAmt, pc.explode.r.y * explodeAmt, pc.explode.r.z * explodeAmt);
      tmpQ.setFromEuler(tmpE);

      // intro: fragments fly in with staggered expo
      const a = finaleMode ? 1 : ease.outExpo(clamp01((intro - pc.delay) / (1 - 0.45)));
      if (a < 1) {
        tmpV.lerpVectors(pc.frag.p, tmpV, a);
        tmpQ2.setFromEuler(pc.frag.r);
        tmpQ.slerpQuaternions(tmpQ2, tmpQ, a);
      }

      // to world through the rig
      tmpV.applyMatrix4(this.rig.matrixWorld);
      tmpQ.premultiply(this.rig.quaternion);
      let scale = unitScale;

      // frame the portrait (70-100%), with depth parallax while About scrolls
      if (frame > 0 && pbox && portrait) {
        const fr = pc.frame;
        const centerOffset = (portrait.top + portrait.height / 2 - vh / 2) * (pbox.unit ?? 0);
        const fx = pbox.x + (fr.u - 0.5) * pbox.w;
        const fy = pbox.y - (fr.v - 0.5) * pbox.h + centerOffset * fr.depth * 0.18;
        tmpV2.set(fx, fy, fr.depth * 0.25);
        tmpV.lerp(tmpV2, frame);
        tmpE.set(0.25 + fr.spin * 0.6, fr.spin * 1.6 + time * 0.08 * fr.spin + centerOffset * 0.25, fr.spin * 0.4);
        tmpQ2.setFromEuler(tmpE);
        tmpQ.slerp(tmpQ2, frame);
        // phones: the photo is nearly full width, so keep the orbiting pieces small
        const fit = vw < vh ? 0.6 : 1;
        scale = THREE.MathUtils.lerp(unitScale, (pH / MARK.height) * fr.scale * 0.55 * fit, frame);
      }

      if (leave > 0) {
        tmpV2.set(tmpV.x * 1.8 + (i % 2 ? 1 : -1) * 2, tmpV.y + 2.5 + i * 0.2, tmpV.z + 1.5);
        tmpV.lerp(tmpV2, leave);
        scale *= 1 - leave;
      }

      pc.obj.position.copy(tmpV);
      pc.obj.quaternion.copy(tmpQ);
      pc.obj.scale.setScalar(Math.max(scale, 1e-5));
      pc.obj.visible = scale > 1e-4;
    }

    // ── light: studio reveal + rotation with scroll ───────────────────────
    const reveal = finaleMode ? 0.6 + 0.4 * this.smooth.finale : 0.25 + 0.75 * ease.outCubic(intro);
    const turn = (finaleMode ? 0.5 : clamp01(m.light)) * Math.PI * 1.1;
    this.key.position.set(Math.cos(turn + 2.3) * 7 + this.smooth.px * 2, 5 + this.smooth.py * 2, Math.sin(turn + 2.3) * 7 + 4);
    this.key.intensity = 2.4 * reveal;
    this.rim.intensity = (1.2 + Math.sin(turn) * 0.8) * reveal;
    this.fill.intensity = (0.25 + clamp01(m.core) * 0.5) * reveal;
    this.envBase = 0.45 + 0.55 * reveal;
    this.applyEnvIntensity(this.envBase);

    // ── contact shadow: grounds the assembled sculpture, lifts away as it separates
    const grounded = finaleMode ? ease.outCubic(this.smooth.finale) : ease.outCubic(intro) * (1 - explode * 0.75) * (1 - frame) * (1 - leave) * (1 - dolly);
    this.shadow.visible = grounded > 0.01;
    if (this.shadow.visible) {
      this.shadow.position.set(box.x + side, box.y - box.h * 0.56, -1.2);
      this.shadow.scale.set(box.w * 0.95, box.h * 0.16, 1);
      this.shadow.quaternion.copy(this.camera.quaternion);
      this.shadow.material.opacity = 0.4 * grounded;
    }

    // ── glow: luminous internals ──────────────────────────────────────────
    const coreAmt = finaleMode ? 0.25 + 0.75 * (1 - this.smooth.finale) * 0.6 + 0.3 * this.smooth.finale : clamp01(m.core);
    const pulse = 0.85 + Math.sin(time * 2.2) * 0.15;
    for (const g of this.glows) {
      const o = g.kind === "core" ? coreAmt * 0.9 : (g.base + coreAmt * 0.5) * reveal;
      (g.sprite.material as THREE.SpriteMaterial).opacity = o * 0.5 * pulse * (1 - leave);
    }
    for (const e of this.emissive) {
      const k = Math.min(1, (e.base + coreAmt * (1 - e.base)) * (0.4 + 0.6 * reveal));
      e.mat.color.copy(e.color).multiplyScalar(k);
    }

    // ── intro beam ────────────────────────────────────────────────────────
    const bp = s.intro.beam;
    this.beam.visible = bp > 0.001 && bp < 0.999 && !finaleMode;
    if (this.beam.visible) {
      this.beam.material.uniforms.uP.value = bp;
      this.beam.position.set(box.x, box.y, 1.5);
      this.beam.scale.set(box.w * 1.6, box.h * 1.6, 1);
      this.beam.quaternion.copy(this.camera.quaternion);
      const bx = box.x + (bp * 1.6 - 0.8) * box.w * 1.1;
      this.beamLight.position.set(bx, box.y + box.h * 0.2, 2.2);
      this.beamLight.intensity = Math.sin(clamp01(bp) * Math.PI) * 40;
    } else this.beamLight.intensity = 0;
  }

  private envApplied = -1;
  private applyEnvIntensity(k: number) {
    if (Math.abs(k - this.envApplied) < 0.01) return;
    this.envApplied = k;
    this.mats.titanium.envMapIntensity = 1.1 * k;
    this.mats.chrome.envMapIntensity = 1.25 * k;
    this.mats.acrylic.envMapIntensity = 1.1 * k;
  }

  /** Restore shared material intensities before another scene renders. */
  restoreMaterials() {
    this.envApplied = -1;
    this.mats.titanium.envMapIntensity = 1.1;
    this.mats.chrome.envMapIntensity = 1.25;
    this.mats.acrylic.envMapIntensity = 1.1;
  }
}
