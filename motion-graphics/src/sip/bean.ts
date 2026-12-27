import * as THREE from "three";

const BANDS = 3;
const GAP = 0.1;
const DUTY = 0.7;
const LONG = 150;
const ACROSS = 14;
const HALF_WIDTH = 0.72;
const DOME = 0.3;

/**
 * The logo bean, two units tall. Each band runs from tip to tip, bending from the S in the
 * middle out to the edge, and is rounded like a poured ribbon.
 */
export function beanGeometry() {
  const g = new THREE.BufferGeometry();
  const count = BANDS * 2 * (LONG + 1) * (ACROSS + 1);
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const index: number[] = [];
  for (let b = 0; b < BANDS * 2; b++) {
    const start = b * (LONG + 1) * (ACROSS + 1);
    for (let i = 0; i < LONG; i++)
      for (let j = 0; j < ACROSS; j++) {
        const p = start + i * (ACROSS + 1) + j;
        const q = p + ACROSS + 1;
        // The two halves are mirrored, so their triangles wind the other way.
        if (b < BANDS) index.push(p, p + 1, q, q, p + 1, q + 1);
        else index.push(p, q, p + 1, q, q + 1, p + 1);
      }
  }
  g.setIndex(index);
  return g;
}

/** `wave` 0 is the exact logo. Higher values let the bands flow like liquid. */
export function shapeBean(g: THREE.BufferGeometry, wave: number, time: number) {
  const position = g.attributes.position as THREE.BufferAttribute;
  const edge = (u: number, y: number) => {
    const w = HALF_WIDTH * Math.sqrt(Math.max(0, 1 - y * y));
    const s = 0.442 * Math.sin(Math.PI * y) * Math.max(0, 1 - y * y) ** 0.35;
    const flow = wave * Math.sin(y * 4.2 - time * 4.4 + u * 1.7) * Math.sqrt(Math.max(0, 1 - y * y));
    return u * w + (1 - Math.abs(u)) * s * Math.sqrt(w / HALF_WIDTH) + flow;
  };
  let n = 0;
  for (const side of [-1, 1])
    for (let b = 0; b < BANDS; b++) {
      const pitch = (1 - GAP) / BANDS;
      const u0 = side * (GAP + pitch * (b + 1 - DUTY));
      const u1 = side * (GAP + pitch * (b + 1));
      for (let i = 0; i <= LONG; i++) {
        const y = -Math.cos((Math.PI * i) / LONG);
        const x0 = edge(u0, y);
        const x1 = edge(u1, y);
        for (let j = 0; j <= ACROSS; j++) {
          const c = -Math.cos((Math.PI * j) / ACROSS);
          const x = x0 + ((x1 - x0) * (c + 1)) / 2;
          const inside = Math.max(0, 1 - (x / HALF_WIDTH) ** 2 - y * y);
          // The logo is drawn with y pointing down.
          position.setXYZ(n++, x, -y, DOME * Math.sqrt(inside) + 0.42 * Math.abs(x1 - x0) * Math.sqrt(1 - c * c));
        }
      }
    }
  position.needsUpdate = true;
  g.computeVertexNormals();
}
