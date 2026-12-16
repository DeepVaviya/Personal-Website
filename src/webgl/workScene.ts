import * as THREE from "three";
import { stage, readAnchor } from "@/lib/stage";
import { composeScreen, loadImage, rectToWorld, ease, clamp01, damp, type Materials, type ScreenInfo } from "./assets";
import { createLaptop, type Laptop } from "./laptop";
import { createProps, type Prop } from "./props";
import type { QualitySettings } from "./quality";

const DIST = 10;

export interface ProjectLite extends ScreenInfo {
  glow: string;
  dark: boolean;
  studio: number; // 0 pearl · 1 graphite · 2 espresso
  src: string;
  small: string;
}

const lerp = THREE.MathUtils.lerp;

export class WorkScene {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  private stageGroup = new THREE.Group();
  private laptop: Laptop;
  private props: Prop[];
  private textures: THREE.CanvasTexture[] = [];
  private requested: boolean[] = [];
  private colors: THREE.Color[];
  private glows: THREE.Color[];
  private key = new THREE.DirectionalLight(0xffffff, 2.2);
  private rim = new THREE.DirectionalLight(0xc9e5ff, 2);
  private fill = new THREE.DirectionalLight(0x315bff, 0.6);
  private shadowMat: THREE.MeshBasicMaterial;
  private backdrop: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private sm = { pos: 0, open: 0, px: 0, py: 0 };
  private col = new THREE.Color();
  private glw = new THREE.Color();

  constructor(
    private renderer: THREE.WebGLRenderer,
    private q: QualitySettings,
    mats: Materials,
    private env: THREE.Texture,
    private envDark: THREE.Texture[], // [graphite, espresso]
    private projects: ProjectLite[],
  ) {
    this.scene.environment = env;
    this.camera.position.set(0, 0, DIST);
    this.key.position.set(-3, 6, 5);
    this.rim.position.set(5, 2, -5);
    this.fill.position.set(-5, -1, 3);
    this.scene.add(this.key, this.rim, this.fill, this.stageGroup);

    this.colors = projects.map((p) => new THREE.Color(p.color));
    this.glows = projects.map((p) => new THREE.Color(p.glow));

    this.backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 8),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uColor: { value: new THREE.Color() }, uAlpha: { value: 0 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `
          uniform vec3 uColor; uniform float uAlpha; varying vec2 vUv;
          void main(){
            vec2 p = vUv - 0.5; p.x *= 1.75;
            float g = smoothstep(0.5, 0.0, length(p));
            gl_FragColor = vec4(uColor, g * g * uAlpha);
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.backdrop.position.set(0, 0.2, -4.5);
    this.stageGroup.add(this.backdrop);

    this.laptop = createLaptop(q, mats);
    this.stageGroup.add(this.laptop.root);

    // contact shadow
    this.shadowMat = new THREE.MeshBasicMaterial({ map: mats.glow, color: 0x17181c, transparent: true, opacity: 0.45, depthWrite: false });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.2), this.shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, -0.83, 0.3);
    this.laptop.root.add(shadow);

    this.props = createProps(q);
    this.props.forEach((p) => this.stageGroup.add(p.group));

    // small placeholder title cards until screenshots stream in
    projects.forEach((p) => {
      const c = document.createElement("canvas");
      composeScreen(c, p, null, 640);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      this.textures.push(t);
      this.requested.push(false);
    });
    this.laptop.screen.uniforms.tA.value = this.textures[0];
    this.laptop.screen.uniforms.tB.value = this.textures[1] ?? this.textures[0];
  }

  /** Lazy-load a project's screenshot (only near the visitor's position). */
  ensure(i: number) {
    if (i < 0 || i >= this.projects.length || this.requested[i]) return;
    this.requested[i] = true;
    const p = this.projects[i];
    const src = this.q.screenRes >= 1600 ? p.src : p.small;
    loadImage(src)
      .then((img) => {
        // a fresh texture: GPU storage is immutable, so the larger canvas
        // cannot be re-uploaded into the placeholder's allocation
        const old = this.textures[i];
        const canvas = document.createElement("canvas");
        composeScreen(canvas, p, img, this.q.screenRes);
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = old.anisotropy;
        this.renderer.initTexture(tex);
        this.textures[i] = tex;
        old.dispose();
        const prop = this.props[i];
        if (prop?.setImage) {
          const raw = new THREE.Texture(img);
          raw.colorSpace = THREE.SRGBColorSpace;
          raw.wrapS = raw.wrapT = THREE.ClampToEdgeWrapping;
          raw.needsUpdate = true;
          prop.setImage(raw);
        }
      })
      .catch(() => {
        // keep the title card — the DOM still shows every link and detail
      });
  }

  resize(w: number, h: number) {
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.8 ? 36 : 30;
    this.camera.updateProjectionMatrix();
  }

  update(time: number, dt: number, vw: number, vh: number) {
    const s = stage.work;
    const n = this.projects.length;
    this.sm.pos = damp(this.sm.pos, Math.min(n - 1, Math.max(0, s.pos)), 10, dt);
    this.sm.open = damp(this.sm.open, clamp01(s.open), 10, dt);
    this.sm.px = damp(this.sm.px, stage.pointer.x, 3, dt);
    this.sm.py = damp(this.sm.py, stage.pointer.y, 3, dt);

    const anchor = readAnchor("device");
    if (!anchor) return;
    const box = rectToWorld(anchor, this.camera, DIST, vw, vh);
    const sc = Math.min(box.w / 3.9, box.h / 2.7);
    this.stageGroup.position.set(box.x, box.y, 0);
    this.stageGroup.scale.setScalar(sc);

    const pos = this.sm.pos;
    const i = Math.min(Math.floor(pos), n - 2);
    const fr = pos - i;
    const f = ease.smooth(0.28, 0.72, fr);
    this.ensure(i);
    this.ensure(i + 1);
    if (fr > 0.4) this.ensure(i + 2);

    // ── laptop: side angle → front; dips between projects ────────────────
    const o = ease.inOutCubic(this.sm.open);
    const dip = Math.sin(f * Math.PI);
    const dir = i % 2 ? -1 : 1;
    const lap = this.laptop;
    lap.root.rotation.set(
      lerp(0.62, 0.2, o) + dip * 0.07 - this.sm.py * 0.05,
      lerp(-1.25, -0.16, o) + dip * 0.5 * dir + this.sm.px * 0.14,
      lerp(-0.16, 0, o) + dip * 0.03 * dir,
      "YXZ",
    );
    lap.root.position.set(lerp(1.5, 0, o) + dip * 0.15 * dir, lerp(-1, 0, o) + Math.sin(time * 0.9) * 0.025, lerp(-2.2, 0, o) - dip * 0.35);
    lap.lid.rotation.x = -lerp(0, 1.9, ease.inOutCubic(ease.smooth(0.18, 0.86, this.sm.open)));

    const u = lap.screen.uniforms;
    u.tA.value = this.textures[i];
    u.tB.value = this.textures[i + 1];
    u.uMix.value = f;
    u.uPower.value = ease.smooth(0.7, 1, this.sm.open);
    u.uTime.value = time;

    // ── environment colour & light ───────────────────────────────────────
    this.col.copy(this.colors[i]).lerp(this.colors[i + 1], f);
    this.glw.copy(this.glows[i]).lerp(this.glows[i + 1], f);
    u.uTint.value.copy(this.col);
    this.key.color.setRGB(1, 1, 1).lerp(this.col, 0.22);
    this.key.position.set(-3 + Math.sin(time * 0.2) * 0.5 + this.sm.px * 1.5, 6, 5);
    this.rim.color.copy(this.col);
    this.rim.intensity = 2.2 + dip * 1.5;
    this.fill.color.copy(this.glw);
    if (lap.screenLight) {
      lap.screenLight.color.copy(this.col);
      lap.screenLight.intensity = 1.4 * u.uPower.value;
    }
    this.backdrop.material.uniforms.uColor.value.copy(this.glw);
    this.backdrop.material.uniforms.uAlpha.value = 0.7 * o;

    // ── studio: pearl for the light projects, graphite / espresso for the dark ones;
    // the reflections slide across the silver shell between projects
    const effective = i + f;
    const dark = lerp(this.projects[i].dark ? 1 : 0, this.projects[i + 1].dark ? 1 : 0, f);
    const near = this.projects[f < 0.5 ? i : i + 1];
    const envNow = near.studio > 0 ? this.envDark[near.studio - 1] : this.env;
    if (this.scene.environment !== envNow) this.scene.environment = envNow;
    this.scene.environmentRotation.set(0, effective * 0.75 + this.sm.px * 0.2 + time * 0.02, 0);
    this.shadowMat.opacity = lerp(0.42, 0.75, dark) * o;

    // ── props weight by distance to the project ──────────────────────────
    for (let k = 0; k < this.props.length; k++) {
      // lower tiers keep every prop but dim them, rather than dropping the idea
      const w = clamp01(1 - Math.abs(effective - k) * 1.5) * o * (0.6 + 0.4 * this.q.props);
      const local = k === i ? fr : k === i + 1 ? fr - 1 : 0;
      this.props[k].group.visible = w > 0.004;
      if (w > 0.004) this.props[k].update(w, time, clamp01(Math.abs(local)), s.velocity);
    }
  }
}
