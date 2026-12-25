import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import opentype, { type Font } from "opentype.js";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { inflateLetter } from "./inflate";
import { FADE, FALL, landing, SECONDS, pour, SWEEP, TAGLINE } from "./timing";
import { type Theme, THEMES } from "./themes";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** Every letter is scaled to this height, so rows stack without gaps. */
const CAP = 1;
/** Thickness of a cup rim. */
const RIM = 0.125;

type Letter = { geometry: THREE.BufferGeometry; x: number; y: number; color: string; index: number; cup: number };

function cupRim() {
  const geometry = new THREE.TorusGeometry(CAP / 2 - RIM, RIM, 48, 160);
  geometry.translate(0, CAP / 2, 0);
  return { geometry, width: CAP };
}

/** Turns each glyph into a thick, round edged ceramic letter standing on its own base. */
function buildLetters(font: Font, lines: string[], theme: Theme) {
  const { colors, cup } = THEMES[theme];
  const letters: Letter[] = [];
  let width = 0;
  let index = 0;
  let cups = 0;
  // The bottom row lands first, so the top row has something to stand on.
  [...lines].reverse().forEach((line, row) => {
    const start = letters.length;
    let x = 0;
    for (const char of line.toUpperCase()) {
      const isCup = !!cup && char === "O";
      const { geometry, width: w } = isCup ? cupRim() : inflateLetter(font, char, CAP);
      letters.push({ geometry, x: x + w / 2, y: row * CAP, color: "", index: index++, cup: isCup ? cups++ : -1 });
      x += w + 0.05;
    }
    x -= 0.05;
    width = Math.max(width, x);
    for (const l of letters.slice(start)) l.x -= x / 2;
  });
  letters.forEach((l) => (l.color = l.cup >= 0 ? cup! : colors[l.index % colors.length]));
  return { letters, width, height: lines.length * CAP };
}

/** Falls with real gravity, then two small bounces and a wobble that dies out. */
function drop(t: number, index: number) {
  const since = t - landing(index);
  if (since < 0) {
    const left = Math.min(1, -since / FALL);
    return { y: 4.6 * (1 - (1 - left) ** 2), tilt: 0.16 * left * (index % 2 ? 1 : -1) };
  }
  let y = 0;
  let at = 0;
  for (const [length, height] of [[0.24, 0.13], [0.14, 0.035]]) {
    const k = (since - at) / length;
    if (k >= 0 && k <= 1) y = height * 4 * k * (1 - k);
    at += length;
  }
  return { y, tilt: 0.055 * Math.exp(-since * 7) * Math.sin(since * 26) * (index % 2 ? 1 : -1) };
}

function studioLights() {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x050405);
  const box = (color: string, power: number, w: number, h: number, pos: [number, number, number]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    env.add(m);
  };
  box("#ffb27a", 8, 2.6, 6, [-6, 2.4, 3]);
  box("#6fe3e8", 6, 1.4, 6, [6, 2, 1]);
  box("#ffffff", 7, 6, 1.1, [0, 6.4, 2.2]);
  box("#ffffff", 5, 0.7, 7, [-5, 0.5, 6.4]);
  box("#ffffff", 2.4, 0.3, 7, [-3.6, 0.5, 7.2]);
  box("#7a2a08", 2, 14, 3, [0, -4, 0]);
  return env;
}

/** Coffee seen from above: dark in the middle, a crema edge and a poured heart. */
function coffeeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  grad.addColorStop(0, "#3a1406");
  grad.addColorStop(0.45, "#4a1c08");
  grad.addColorStop(0.74, "#7a3710");
  grad.addColorStop(1, "#b06a30");
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 512);
  const heart = (scale: number, color: string) => {
    g.save();
    g.translate(256, 262);
    g.scale(scale, scale);
    g.beginPath();
    g.moveTo(0, 100);
    g.bezierCurveTo(-55, 55, -112, 18, -100, -40);
    g.bezierCurveTo(-88, -92, -22, -92, 0, -44);
    g.bezierCurveTo(22, -92, 88, -92, 100, -40);
    g.bezierCurveTo(112, 18, 55, 55, 0, 100);
    g.fillStyle = color;
    g.fill();
    g.restore();
  };
  heart(1.4, "#b36a2e");
  heart(1.22, "#fbe6c8");
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function coffeeSurface() {
  const g = new THREE.RingGeometry(0, 1, 96, 20);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * (1 - p.getX(i) ** 2 - p.getY(i) ** 2));
  g.computeVertexNormals();
  return g;
}

function glowTexture(theme: Theme) {
  const { wall, glows } = THEMES[theme];
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = wall;
  g.fillRect(0, 0, 512, 512);
  for (const [x, y, r, rgb] of glows) {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    for (let i = 0; i <= 10; i++) grad.addColorStop(i / 10, `rgba(${rgb},${(1 - i / 10) ** 2 * 0.85})`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function World({ font, lines, theme, t }: { font: Font; lines: string[]; theme: Theme; t: number }) {
  const look = THEMES[theme];
  const { gl, scene, camera, size } = useThree();
  const { letters, width, height } = useMemo(() => buildLetters(font, lines, theme), [font, lines, theme]);
  const glow = useMemo(() => glowTexture(theme), [theme]);
  const coffee = useMemo(
    () => ({
      geometry: coffeeSurface(),
      material: new THREE.MeshPhysicalMaterial({ map: coffeeTexture(), roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide }),
    }),
    [],
  );
  const materials = useMemo(
    () => letters.map((l) => new THREE.MeshPhysicalMaterial({ color: l.color, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.025 })),
    [letters],
  );

  useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    scene.environment = pmrem.fromScene(studioLights(), 0, 0.1, 40, { size: 512 }).texture;
    pmrem.dispose();
  }, [gl, scene]);

  // A strip of light crosses the glaze once everything has landed.
  const sweep = interpolate(t, [0, SWEEP, SWEEP + 1.5, SECONDS], [-0.5, -0.32, 1.02, 1.16], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const power = interpolate(t, [0, 0.6, FADE, SECONDS - 0.06], [0.25, 1, 1, 0], clamp);
  scene.environmentRotation.set(0, sweep, 0);
  scene.environmentIntensity = power;

  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;
    const half = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const fit = Math.max(width / (2 * half * aspect * 0.88), height / (2 * half * 0.5)) + 0.4;
    const settle = Easing.out(Easing.poly(4))(Math.min(1, t / 3.4));
    const dist = fit * (0.8 + 0.2 * settle) * (1 - 0.012 * Math.max(0, t - 3));
    const orbit = interpolate(settle, [0, 1], [-0.62, 0.0]) + 0.035 * Math.max(0, t - 2);
    // Each touchdown nudges the camera a little.
    let shake = 0;
    for (const l of letters) {
      const s = t - landing(l.index);
      if (s > 0) shake += 0.012 * Math.exp(-s * 11) * Math.sin(s * 60);
    }
    const target = height * 0.44;
    cam.position.set(Math.sin(orbit) * dist, target + 0.12 + 0.5 * settle + shake, Math.cos(orbit) * dist);
    cam.lookAt(0, target + shake, 0);
    cam.updateProjectionMatrix();
  });

  const objects = letters.map((l, i) => {
    const d = drop(t, l.index);
    const full = l.cup < 0 ? 0 : interpolate(t, [pour(l.cup), pour(l.cup) + 0.75], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.1)) });
    return (
      <group key={i} position={[l.x, l.y + d.y, 0]} rotation={[0, 0, d.tilt]}>
        <mesh geometry={l.geometry} material={materials[i]} />
        {full > 0.001 && (
          <mesh geometry={coffee.geometry} material={coffee.material} position={[0, CAP / 2, 0.03]} scale={[(CAP / 2 - RIM * 1.6) * full, (CAP / 2 - RIM * 1.6) * full, 1]} />
        )}
      </group>
    );
  });
  const wall = (
    <mesh position={[0, 7, -7]}>
      <planeGeometry args={[34, 14]} />
      <meshBasicMaterial map={glow} color={new THREE.Color().setScalar(power)} toneMapped={false} />
    </mesh>
  );
  return (
    <>
      <directionalLight position={[-4, 5, 5]} intensity={1.3 * power} color="#ffc79a" />
      {objects}
      {wall}
      <group scale={[1, -1, 1]}>
        {objects}
        {wall}
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[60, 40]} />
        <meshBasicMaterial color={new THREE.Color(look.table).multiplyScalar(power)} transparent opacity={look.tableOpacity} toneMapped={false} />
      </mesh>
    </>
  );
}

export function Title({ name, lines, tagline, theme }: { name: string; lines: string[]; tagline: string; theme: Theme }) {
  const { width, height, fps } = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const [font, setFont] = useState<Font | null>(null);
  const [handle] = useState(() => delayRender("Loading fonts"));

  useEffect(() => {
    const face = new FontFace("Alexandria", `url(${staticFile("alexandria-500.woff2")})`, { weight: "500" });
    Promise.all([
      fetch(staticFile("alexandria-800.ttf")).then((r) => r.arrayBuffer()),
      face.load().then((f) => (document.fonts as unknown as Set<FontFace>).add(f)),
    ]).then(([data]) => setFont(opentype.parse(data)));
  }, []);
  useEffect(() => {
    if (font) continueRender(handle);
  }, [font, handle]);

  const tall = height > width;
  const out = interpolate(t, [FADE, SECONDS - 0.06], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {font && (
        <ThreeCanvas width={width} height={height} camera={{ fov: 26, near: 0.1, far: 80 }} gl={{ antialias: true, toneMappingExposure: 1.05 }}>
          <World font={font} lines={lines} theme={theme} t={t} />
        </ThreeCanvas>
      )}
      <div
        style={{
          position: "absolute", left: 0, right: 0, ...(tall ? { top: "24%" } : { bottom: "4%" }), display: "flex", justifyContent: "center",
          font: `500 ${tall ? 58 : 50}px Alexandria`, color: THEMES[theme].ink, opacity: out, whiteSpace: "pre",
        }}
      >
        {[...tagline].map((c, i) => {
          const k = interpolate(t, [TAGLINE + i * 0.028, TAGLINE + 0.7 + i * 0.028], [0, 1], { ...clamp, easing: Easing.out(Easing.exp) });
          return (
            <span key={i} style={{ overflow: "hidden", padding: "0.1em 0 0.3em" }}>
              <span style={{ display: "inline-block", transform: `translateY(${(1 - k) * 130}%)` }}>{c}</span>
            </span>
          );
        })}
      </div>
      <Audio src={staticFile(`sound-${name}.wav`)} />
    </AbsoluteFill>
  );
}
