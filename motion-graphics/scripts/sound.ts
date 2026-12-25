// Makes the soundtrack from scratch, in time with the picture: a ceramic clink for every
// landing, air for the light sweep, and a soft chord. No samples, so no licences to check.
import { writeFileSync } from "node:fs";
import { FADE, landing, pour, SECONDS, SWEEP, TAGLINE, TITLES } from "../src/timing.ts";
import { THEMES } from "../src/themes.ts";

const RATE = 48000;
for (const [name, title] of Object.entries(TITLES)) {
  const n = Math.round(RATE * SECONDS);
  const left = new Float64Array(n);
  const right = new Float64Array(n);
  let seed = 7;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;

  function add(start: number, length: number, pan: number, voice: (t: number) => number) {
    const from = Math.round(start * RATE);
    for (let i = 0; i < length * RATE && from + i < n; i++) {
      const v = voice(i / RATE);
      left[from + i] += v * Math.cos(((pan + 1) * Math.PI) / 4);
      right[from + i] += v * Math.sin(((pan + 1) * Math.PI) / 4);
    }
  }
  const sine = (f: number, t: number) => Math.sin(2 * Math.PI * f * t);

  const word = title.wide.join("");
  const count = word.length;
  const scale = [0, 3, 7, 10, 12, 15, 19, 22];
  for (let i = 0; i < count; i++) {
    const f = 520 * 2 ** (scale[i % scale.length] / 12);
    const at = landing(i);
    add(at, 1.4, (i / Math.max(1, count - 1)) * 1.2 - 0.6, (t) =>
      0.17 * sine(f, t) * Math.exp(-t * 7) + 0.09 * sine(f * 2.76, t) * Math.exp(-t * 13) + 0.05 * sine(f * 5.4, t) * Math.exp(-t * 24) + 0.12 * noise() * Math.exp(-t * 300));
    add(at, 0.4, 0, (t) => 0.42 * Math.sin(2 * Math.PI * (52 * t + 3.2 * (1 - Math.exp(-t * 28)))) * Math.exp(-t * 12));
    add(at + 0.24, 0.3, 0, (t) => 0.045 * sine(f * 1.5, t) * Math.exp(-t * 26));
  }

  // A round little "bloop" as each cup fills.
  if (THEMES[title.theme].cup) {
    [...word.toUpperCase()].filter((c) => c === "O").forEach((_, i) => {
      let phase = 0;
      add(pour(i), 0.5, i ? 0.25 : -0.25, (t) => {
        phase += (2 * Math.PI * (230 + i * 60 + 420 * (1 - Math.exp(-t * 9)))) / RATE;
        return 0.2 * Math.sin(phase) * Math.min(1, t * 60) * Math.exp(-t * 9);
      });
    });
  }

  let low = 0;
  add(SWEEP - 0.1, 1.8, 0, (t) => {
    const k = t / 1.8;
    const open = Math.sin(Math.PI * k) ** 2;
    low += (0.02 + 0.16 * open) * (noise() - low);
    return 0.34 * low * open;
  });

  [130.81, 196, 261.63, 311.13, 392].forEach((f, i) =>
    add(TAGLINE - 0.35, SECONDS, i % 2 ? 0.5 : -0.5, (t) => 0.05 * (sine(f, t) + 0.5 * sine(f * 1.003, t)) * Math.min(1, t / 0.7) * Math.exp(-t * 0.35)));

  // A short echo gives the room some size.
  for (const [delay, gain] of [[0.031, 0.25], [0.067, 0.2], [0.113, 0.16], [0.181, 0.11]]) {
    const d = Math.round(delay * RATE);
    for (let i = n - 1; i >= d; i--) {
      left[i] += right[i - d] * gain;
      right[i] += left[i - d] * gain;
    }
  }

  let peak = 0;
  for (let i = 0; i < n; i++) {
    const end = Math.min(1, Math.max(0, (SECONDS - i / RATE) / (SECONDS - FADE + 0.2)));
    left[i] = Math.tanh(left[i] * 1.1) * end;
    right[i] = Math.tanh(right[i] * 1.1) * end;
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  }
  const wav = Buffer.alloc(44 + n * 4);
  wav.write("RIFF", 0); wav.writeUInt32LE(36 + n * 4, 4); wav.write("WAVEfmt ", 8); wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22); wav.writeUInt32LE(RATE, 24); wav.writeUInt32LE(RATE * 4, 28);
  wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    wav.writeInt16LE(Math.round((left[i] / peak) * 0.89 * 32767), 44 + i * 4);
    wav.writeInt16LE(Math.round((right[i] / peak) * 0.89 * 32767), 46 + i * 4);
  }
  writeFileSync(new URL(`../public/sound-${name}.wav`, import.meta.url), wav);
  console.log(`Wrote public/sound-${name}.wav`);
}
