import type { Font } from "opentype.js";
import * as THREE from "three";

const CELL = 0.0115;
const HALF_DEPTH = 0.17;
const ROUND = 0.15;
const SOFTEN = 2; // Blur passes that round off sharp corners.

type Edge = [number, number, number, number];

function outline(font: Font, char: string, size: number): Edge[] {
  const edges: Edge[] = [];
  let x = 0, y = 0, sx = 0, sy = 0;
  const to = (nx: number, ny: number) => {
    if (nx !== x || ny !== y) edges.push([x, y, nx, ny]);
    x = nx;
    y = ny;
  };
  for (const c of font.getPath(char, 0, 0, size).commands) {
    if (c.type === "M") [x, y, sx, sy] = [c.x, -c.y, c.x, -c.y];
    else if (c.type === "L") to(c.x, -c.y);
    else if (c.type === "Z") to(sx, sy);
    else {
      const p0 = new THREE.Vector2(x, y);
      const end = new THREE.Vector2(c.x, -c.y);
      const curve = c.type === "Q"
        ? new THREE.QuadraticBezierCurve(p0, new THREE.Vector2(c.x1, -c.y1), end)
        : new THREE.CubicBezierCurve(p0, new THREE.Vector2(c.x1, -c.y1), new THREE.Vector2(c.x2, -c.y2), end);
      for (const p of curve.getPoints(10).slice(1)) to(p.x, p.y);
    }
  }
  return edges;
}

/**
 * An inflated letter, exactly `cap` tall, standing on y = 0 and centred on x and z.
 * Works from the distance to the outline, so thin strokes and tight corners stay clean.
 */
export function inflateLetter(font: Font, char: string, cap: number) {
  const probe = font.getPath(char, 0, 0, 1).getBoundingBox();
  const size = cap / (probe.y2 - probe.y1);
  const width = (probe.x2 - probe.x1) * size;
  const edges = outline(font, char, size);
  const pad = 3;
  const x0 = probe.x1 * size - pad * CELL;
  const y0 = -probe.y2 * size - pad * CELL;
  const nx = Math.ceil(width / CELL) + pad * 2 + 1;
  const ny = Math.ceil(cap / CELL) + pad * 2 + 1;
  const nz = Math.ceil((HALF_DEPTH * 2) / CELL) + pad * 2 + 1;
  const z0 = (-(nz - 1) / 2) * CELL;

  // Distance to the outline, negative inside.
  let flat = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const px = x0 + i * CELL;
      const py = y0 + j * CELL;
      let best = Infinity;
      let inside = false;
      for (const [ax, ay, bx, by] of edges) {
        const dx = bx - ax;
        const dy = by - ay;
        const k = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
        best = Math.min(best, (px - ax - k * dx) ** 2 + (py - ay - k * dy) ** 2);
        if (ay > py !== by > py && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) inside = !inside;
      }
      flat[j * nx + i] = Math.sqrt(best) * (inside ? -1 : 1);
    }
  }
  for (let pass = 0; pass < SOFTEN * 2; pass++) {
    const step = pass % 2 ? nx : 1;
    const next = flat.slice();
    for (let j = 2; j < ny - 2; j++)
      for (let i = 2; i < nx - 2; i++) {
        const n = j * nx + i;
        next[n] = (flat[n - 2 * step] + 4 * flat[n - step] + 6 * flat[n] + 4 * flat[n + step] + flat[n + 2 * step]) / 16;
      }
    flat = next;
  }

  const field = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) {
    const b = Math.abs(z0 + k * CELL) - HALF_DEPTH + ROUND;
    for (let n = 0; n < nx * ny; n++) {
      const a = flat[n] + ROUND;
      field[k * nx * ny + n] = Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - ROUND;
    }
  }

  // Surface nets: one vertex in every cell that the surface passes through.
  const at = (i: number, j: number, k: number) => field[(k * ny + j) * nx + i];
  const ids = new Int32Array(field.length).fill(-1);
  const position: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  const v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let mask = 0;
        for (let c = 0; c < 8; c++) {
          v[c] = at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2));
          if (v[c] < 0) mask |= 1 << c;
        }
        if (mask === 0 || mask === 255) continue;
        let sx = 0, sy = 0, sz = 0, count = 0;
        for (let c = 0; c < 8; c++)
          for (const bit of [1, 2, 4]) {
            const d = c | bit;
            if (d === c || v[c] < 0 === v[d] < 0) continue;
            const t = v[c] / (v[c] - v[d]);
            sx += (c & 1) + (bit === 1 ? t : 0);
            sy += ((c >> 1) & 1) + (bit === 2 ? t : 0);
            sz += (c >> 2) + (bit === 4 ? t : 0);
            count++;
          }
        const fx = sx / count, fy = sy / count, fz = sz / count;
        ids[(k * ny + j) * nx + i] = position.length / 3;
        position.push(x0 + (i + fx) * CELL - (probe.x1 * size + width / 2), y0 + (j + fy) * CELL + probe.y2 * size, z0 + (k + fz) * CELL);
        // The slope of the field is the surface direction, blended inside the cell.
        const mix = (a: number, b: number, t: number) => a + (b - a) * t;
        const gx = mix(mix(v[1] - v[0], v[3] - v[2], fy), mix(v[5] - v[4], v[7] - v[6], fy), fz);
        const gy = mix(mix(v[2] - v[0], v[3] - v[1], fx), mix(v[6] - v[4], v[7] - v[5], fx), fz);
        const gz = mix(mix(v[4] - v[0], v[5] - v[1], fx), mix(v[6] - v[2], v[7] - v[3], fx), fy);
        const len = Math.hypot(gx, gy, gz) || 1;
        normal.push(gx / len, gy / len, gz / len);
      }
  const id = (i: number, j: number, k: number) => ids[(k * ny + j) * nx + i];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) =>
    flip ? index.push(a, c, b, a, d, c) : index.push(a, b, c, a, c, d);
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const s = at(i, j, k) < 0;
        if (s !== at(i + 1, j, k) < 0) quad(id(i, j - 1, k - 1), id(i, j, k - 1), id(i, j, k), id(i, j - 1, k), !s);
        if (s !== at(i, j + 1, k) < 0) quad(id(i - 1, j, k - 1), id(i - 1, j, k), id(i, j, k), id(i, j, k - 1), !s);
        if (s !== at(i, j, k + 1) < 0) quad(id(i - 1, j - 1, k), id(i, j - 1, k), id(i, j, k), id(i - 1, j, k), !s);
      }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  geometry.setIndex(index);
  return { geometry, width };
}
