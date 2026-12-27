import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import opentype, { type Font } from "opentype.js";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { inflateLetter } from "../inflate";
import { beanGeometry, shapeBean } from "./bean";
import { GATHERED, LAND, LEAVE, pop, RIPPLE, SHINE } from "./timing";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const CREAM = "#f8e6d6";
const DEEP = "#3a0a16";
/** Type size in scene units. Large, so the hairlines survive being inflated. */
const EM = 3.4;
const TILT = -THREE.MathUtils.degToRad(24);

// Space between neighbouring shapes in thousandths of the type size, as in the logo files.
const GAPS: Record<string, number> = { Si: -4, ip: -2, "S*": 14, "*c": 16, ci: 12, ie: 14, et: 0, ty: -38 };

type Glyph = { geometry: THREE.BufferGeometry; x: number; y: number; rank: number };

function layout(font: Font, rows: string[], inline: boolean) {
  const glyphs: Glyph[] = [];
  const bean = { x: 0, y: 0 };
  let left = 0;
  let width = 0;
  rows.forEach((row, r) => {
    const base = inline ? 0 : -r * 0.86 * EM;
    let x = inline ? left : 0;
    [...row].forEach((char, i) => {
      if (i) x += (GAPS[row[i - 1] + char] * EM) / 1000;
      if (char === "*") {
        bean.x = x + 0.3 * EM;
        bean.y = base + 0.243 * EM;
        x += 0.6 * EM;
        return;
      }
      const box = font.getPath(char, 0, 0, EM).getBoundingBox();
      const { geometry, width: w } = inflateLetter(font, char, box.y2 - box.y1);
      glyphs.push({ geometry, x: x + w / 2, y: base - box.y2, rank: 0 });
      x += w;
    });
    width = Math.max(width, x);
    left = x + 0.2 * EM;
  });
  [...glyphs].sort((a, b) => Math.hypot(a.x - bean.x, a.y - bean.y) - Math.hypot(b.x - bean.x, b.y - bean.y)).forEach((g, i) => (g.rank = i));
  const top = 0.78 * EM;
  const bottom = -(inline ? 0 : 0.86 * EM) - 0.2 * EM;
  // Centre everything on the origin, where the light and the camera point.
  const cx = width / 2;
  const cy = (top + bottom) / 2;
  for (const p of [...glyphs, bean]) {
    p.x -= cx;
    p.y -= cy;
  }
  return { glyphs, bean, width, height: top - bottom };
}

function softboxes() {
  const env = new THREE.Scene();
  env.background = new THREE.Color("#6a4238");
  const box = (power: number, w: number, h: number, pos: [number, number, number], color = "#fff4ea") => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    env.add(m);
  };
  box(7, 7, 1.3, [0, 6.2, 3.4]);
  box(6, 1.3, 6, [-6, 1.6, 3.6]);
  box(3, 0.6, 6, [6.4, 0.6, 2.4], "#ffc9a8");
  box(2.2, 0.35, 7, [-3.2, 0.5, 7.4]);
  return env;
}

function World({ font, tall, t }: { font: Font; tall: boolean; t: number }) {
  const { gl, scene, camera, size } = useThree();
  const place = useMemo(() => layout(font, ["Sip", "S*ciety"], !tall), [font, tall]);
  const geometry = useMemo(beanGeometry, []);
  const red = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#d8102d", roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide }), []);
  const ink = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#36030f", roughness: 0.6, specularIntensity: 0.3, envMapIntensity: 0.4, clearcoat: 1, clearcoatRoughness: 0.04 }), []);

  useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    scene.environment = pmrem.fromScene(softboxes(), 0, 0.1, 40, { size: 512 }).texture;
    ink.envMap = scene.environment;
    pmrem.dispose();
  }, [gl, scene, ink]);
  const light = interpolate(t, [0, GATHERED, SHINE, SHINE + 1.5], [-1.1, 0, 0, 1.5], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  scene.environmentRotation.set(0, light, 0);
  ink.envMapRotation.set(0, light, 0);

  const aspect = size.width / size.height;
  const half = Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2));
  const dist = Math.max(place.width / (2 * half * aspect * 0.86), place.height / (2 * half * 0.62));
  const viewH = 2 * half * dist;
  const hero = Math.min(viewH, viewH * aspect) * 0.36;
  const small = (100 / 340) * EM;

  // Out of the pattern, into the bean.
  const gather = Easing.inOut(Easing.poly(3))(Math.min(1, t / GATHERED));
  const zoom = Math.exp(Math.log(5) * (1 - gather));
  const ripple = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - RIPPLE) / 1.1))) ** 2;
  shapeBean(geometry, 0.16 * (1 - gather) + 0.035 * ripple, t);

  // A hop and one full roll, down into the word.
  const go = interpolate(t, [LEAVE, LAND], [0, 1], clamp);
  const slide = Easing.inOut(Easing.quad)(go);
  const since = t - LAND;
  const bounce = since > 0 ? 0.16 * EM * Math.abs(Math.sin(since * 11)) * Math.exp(-since * 7) : 0;
  const squash = since > 0 ? 0.16 * Math.exp(-since * 9) * Math.cos(since * 24) : 0;
  const arc = viewH * 0.13 * 4 * go * (1 - go);
  const scale = THREE.MathUtils.lerp(hero * zoom, small, slide);
  const bean = {
    x: THREE.MathUtils.lerp(0, place.bean.x, slide),
    y: THREE.MathUtils.lerp(0, place.bean.y, slide) + arc + bounce,
    turn: TILT + 0.9 * (1 - gather) + 2 * Math.PI * slide,
  };

  useLayoutEffect(() => {
    const drift = Easing.out(Easing.quad)(interpolate(t, [LAND, 6.5], [0, 1], clamp));
    camera.position.set(0, 0, dist * (1 - 0.035 * drift));
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  });

  return (
    <>
      <directionalLight
        position={[-6, 10, 26]}
        intensity={2.1}
        color="#fff1e2"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-radius={9}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-camera-far={60}
      />
      {place.glyphs.map((g, i) => {
        const s = t - pop(g.rank);
        if (s <= 0) return null;
        const k = 1 - Math.exp(-s * 8.5) * Math.cos(s * 13);
        return (
          <group key={i} position={[g.x, g.y - 0.25 * EM * (1 - k), 0]} scale={Math.max(0.001, k)} rotation={[0, 0, 0.25 * (1 - k) * (i % 2 ? 1 : -1)]}>
            <mesh geometry={g.geometry} material={ink} castShadow />
          </group>
        );
      })}
      <group position={[bean.x, bean.y, 0]} scale={[scale * (1 + squash), scale * (1 - squash), scale]}>
        <mesh geometry={geometry} material={red} rotation={[0, 0, bean.turn]} castShadow frustumCulled={false} />
      </group>
      <mesh position={[0, 0, -0.42]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <shadowMaterial color="#6b2418" opacity={0.22} />
      </mesh>
    </>
  );
}

export function SipIntro() {
  const { width, height, fps } = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const [font, setFont] = useState<Font | null>(null);
  const [handle] = useState(() => delayRender("Loading font"));
  useEffect(() => {
    fetch(staticFile("gloock-400.ttf")).then((r) => r.arrayBuffer()).then((data) => setFont(opentype.parse(data)));
  }, []);
  useEffect(() => {
    if (font) continueRender(handle);
  }, [font, handle]);
  return (
    <AbsoluteFill style={{ background: CREAM }}>
      {font && (
        <ThreeCanvas flat shadows width={width} height={height} camera={{ fov: 26, near: 0.1, far: 200 }} gl={{ antialias: true, alpha: true }}>
          <World font={font} tall={height > width} t={t} />
        </ThreeCanvas>
      )}
      <Audio src={staticFile("sound-SipSociety.wav")} />
    </AbsoluteFill>
  );
}
