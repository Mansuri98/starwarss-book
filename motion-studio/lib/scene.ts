import * as THREE from "three";
import { type MoveId, poseAt } from "./moves";

const PREVIEW_SECONDS = 3.6;
const HOLD = 0.6;
const RETURN = 1.3;
const FOV = 30;

/** Studio lighting seen only in reflections: hard edged softboxes are what make a surface read as gloss. */
function studioLights() {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x050506);
  const box = (color: number, power: number, w: number, h: number, pos: [number, number, number]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0.5, 0);
    env.add(m);
  };
  box(0xffb27a, 9, 3.2, 5.5, [-6, 3.2, 2.5]);
  box(0x6fe3e8, 5, 1.5, 6, [6.2, 2.6, -0.5]);
  box(0xffffff, 7, 5, 1.1, [0.6, 6.5, 2]);
  box(0xffffff, 1.6, 0.5, 4, [3.4, 2.5, 6]);
  box(0x7a2a08, 2, 14, 3, [0, -4, 0]);
  return env;
}

function backdropTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0b0809";
  g.fillRect(0, 0, 1024, 256);
  const glow = (x: number, y: number, r: number, color: string) => {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "transparent");
    g.fillStyle = grad;
    g.fillRect(0, 0, 1024, 256);
  };
  glow(572, 205, 120, "rgba(226,84,20,.9)");
  glow(446, 180, 110, "rgba(14,112,122,.85)");
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const enamel = (color: string) =>
  new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.32,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.15,
    side: THREE.DoubleSide,
  });

/** Turned on a lathe from [radius, height] points. */
function vase(points: [number, number][], color: string, x: number, z: number) {
  const curve = new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r, y)));
  const foot = new THREE.Vector2(0.001, points[0][1]);
  const mesh = new THREE.Mesh(new THREE.LatheGeometry([foot, ...curve.getPoints(90)], 96), enamel(color));
  mesh.position.set(x, 0, z);
  return mesh;
}

function stillLife() {
  const g = new THREE.Group();
  g.add(
    vase([[0.3, 0], [0.62, 0.16], [0.8, 0.55], [0.66, 0.98], [0.24, 1.3], [0.15, 1.62], [0.25, 1.86], [0.23, 1.87], [0.12, 1.64]], "#ff4d08", 0, 0),
    vase([[0.24, 0], [0.4, 0.1], [0.44, 0.7], [0.42, 1.5], [0.2, 1.95], [0.13, 2.35], [0.17, 2.56], [0.14, 2.56], [0.1, 2.35]], "#04444c", 1.28, -0.95),
    vase([[0.2, 0], [0.5, 0.1], [0.74, 0.36], [0.8, 0.62], [0.77, 0.63], [0.68, 0.38], [0.4, 0.14], [0.02, 0.1]], "#efe2cf", -1.42, -0.45),
    vase([[0.16, 0], [0.24, 0.05], [0.26, 0.6], [0.24, 1.35], [0.3, 1.5], [0.27, 1.5], [0.2, 1.34]], "#140d10", -0.9, -1.7),
  );
  const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.21, 64, 48), enamel("#b30d12"));
  fruit.position.set(0.98, 0.2, 0.78);
  const second = new THREE.Mesh(new THREE.SphereGeometry(0.17, 64, 48), enamel("#ff8a1f"));
  second.position.set(0.62, 0.165, 1.02);
  const backdrop = new THREE.Mesh(
    new THREE.CylinderGeometry(11, 11, 9, 64, 1, true),
    new THREE.MeshBasicMaterial({ map: backdropTexture(), side: THREE.BackSide, toneMapped: false }),
  );
  backdrop.position.y = 4.5;
  g.add(fruit, second, backdrop);
  return g;
}

export class StageScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.1, 60);
  private life = new THREE.Group();
  private picture: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> | null = null;
  private pictureRatio = 1;
  private move: MoveId = "orbit";
  private startedAt = 0;
  private raf = 0;
  private loop = true;
  private recording = false;
  private view = { w: 1, h: 1 };
  private imageTicket = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const lights = studioLights();
    this.scene.environment = pmrem.fromScene(lights, 0, 0.1, 40).texture;
    pmrem.dispose();
    this.scene.background = new THREE.Color(0x0b0809);

    const key = new THREE.DirectionalLight(0xffc79a, 1.6);
    key.position.set(-4, 5, 4);
    this.scene.add(key);

    // The lacquered table: the same objects upside down, seen through a dark sheet.
    const upright = stillLife();
    const mirrored = upright.clone();
    mirrored.scale.y = -1;
    const table = new THREE.Mesh(
      new THREE.CircleGeometry(11, 64),
      new THREE.MeshBasicMaterial({ color: 0x080607, transparent: true, opacity: 0.72, toneMapped: false }),
    );
    table.rotation.x = -Math.PI / 2;
    this.life.add(upright, mirrored, table);
    this.scene.add(this.life);
  }

  resize(w: number, h: number) {
    this.view = { w, h };
    if (!this.recording) this.applySize(w, h, Math.min(window.devicePixelRatio || 1, 2));
  }

  private applySize(w: number, h: number, ratio: number) {
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.fitPicture();
    this.draw();
  }

  async setImage(url: string | null) {
    const ticket = ++this.imageTicket;
    const texture = url ? await new THREE.TextureLoader().loadAsync(url) : null;
    if (ticket !== this.imageTicket) return texture?.dispose();
    if (this.picture) {
      this.scene.remove(this.picture);
      this.picture.material.map?.dispose();
      this.picture.material.dispose();
      this.picture.geometry.dispose();
      this.picture = null;
    }
    this.life.visible = !texture;
    if (texture) {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      this.pictureRatio = texture.image.width / texture.image.height;
      // The middle bulges towards the lens, which gives a flat photo a little parallax.
      const geometry = new THREE.PlaneGeometry(1, 1, 48, 48);
      const p = geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const d = Math.hypot(p.getX(i), p.getY(i)) * 2;
        p.setZ(i, 0.55 * Math.exp(-d * d * 2.2));
      }
      this.picture = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
      this.scene.add(this.picture);
      this.fitPicture();
    }
    this.replay();
  }

  private fitPicture() {
    if (!this.picture) return;
    const h = 2 * 5 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * 1.24;
    const w = h * this.camera.aspect;
    // Cover, like CSS object-fit.
    if (this.pictureRatio > w / h) this.picture.scale.set(h * this.pictureRatio, h, 1);
    else this.picture.scale.set(w, w / this.pictureRatio, 1);
  }

  setMove(move: MoveId) {
    this.move = move;
    this.replay();
  }

  /** Reduced motion: play a move once when it is picked, never on repeat. */
  setLoop(loop: boolean) {
    this.loop = loop;
  }

  replay() {
    if (this.recording) return;
    this.startedAt = performance.now();
    this.resume();
  }

  pause() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  resume() {
    if (this.raf || this.recording) return;
    const tick = () => {
      this.raf = requestAnimationFrame(tick);
      const s = (performance.now() - this.startedAt) / 1000;
      if (this.move === "handheld") {
        if (!this.loop && s > PREVIEW_SECONDS) return this.pause();
        return this.draw(0.5, s * 2);
      }
      const cycle = PREVIEW_SECONDS + HOLD + RETURN;
      if (!this.loop && s > PREVIEW_SECONDS) {
        this.draw(1);
        return this.pause();
      }
      const k = s % cycle;
      if (k < PREVIEW_SECONDS + HOLD) this.draw(k / PREVIEW_SECONDS);
      else this.draw(1 - (k - PREVIEW_SECONDS - HOLD) / RETURN);
      if (this.move === "locked") this.pause();
    };
    this.raf = requestAnimationFrame(tick);
  }

  private draw(t = 0, seconds = PREVIEW_SECONDS) {
    const p = poseAt(this.move, t, seconds);
    const flat = !!this.picture;
    // A photo has no sides, so turn less around it than around real objects.
    const orbit = p.orbit * (flat ? 0.24 : 1);
    const rise = p.rise * (flat ? 0.24 : 1);
    const pan = p.pan * (flat ? 0.3 : 1);
    // Tall frames see less width, so step back until the still life fits.
    const base = flat ? 5 : 6.6 * Math.max(1, 1.12 / this.camera.aspect);
    const dist = base * (flat ? 1 + (p.dist - 1) * 0.8 : p.dist);
    const target = flat ? 0 : 0.98;
    const height = flat ? 0 : 0.42;
    this.camera.position.set(Math.sin(orbit) * dist, target + height + rise * base, Math.cos(orbit) * dist);
    this.camera.lookAt(0, target, 0);
    this.camera.rotateY(pan);
    this.camera.rotateX(p.tilt);
    this.camera.rotateZ(p.roll);
    this.camera.zoom = p.zoom;
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
  }

  /** Films the preview in real time. This is the free draft: no AI model involved. */
  async record(opts: { seconds: number; width: number; height: number; signal: AbortSignal; onProgress: (p: number) => void }) {
    const mime = ["video/mp4;codecs=avc1", "video/webm;codecs=vp9", "video/webm"].find((m) => MediaRecorder.isTypeSupported(m));
    if (!mime || !this.canvas.captureStream) throw new Error("This browser cannot record video. Try a current Chrome or Safari.");
    this.pause();
    this.recording = true;
    this.applySize(opts.width, opts.height, 1);
    const stream = this.canvas.captureStream(30);
    try {
      const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 10_000_000 });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
      const stopped = new Promise<void>((resolve, reject) => {
        recorder.onstop = () => resolve();
        recorder.onerror = () => reject(new Error("The recording stopped early. Try again."));
      });
      recorder.start(500);
      const start = performance.now();
      await new Promise<void>((resolve) => {
        const step = () => {
          const t = (performance.now() - start) / 1000 / opts.seconds;
          this.draw(Math.min(t, 1), opts.seconds);
          opts.onProgress(Math.min(100, Math.round(t * 100)));
          if (t >= 1 || opts.signal.aborted) resolve();
          else requestAnimationFrame(step);
        };
        step();
      });
      recorder.stop();
      await stopped;
      opts.signal.throwIfAborted();
      return new Blob(chunks, { type: mime.split(";")[0] });
    } finally {
      for (const track of stream.getTracks()) track.stop();
      this.recording = false;
      this.resize(this.view.w, this.view.h);
      this.replay();
    }
  }

  dispose() {
    this.pause();
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat()) {
        m.map?.dispose();
        m.dispose();
      }
    });
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}
