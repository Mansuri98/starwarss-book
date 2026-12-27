// A tiny stereo mixer: add voices, then save them as a WAV with a short room echo.
import { writeFileSync } from "node:fs";

export const RATE = 48000;
export const sine = (f: number, t: number) => Math.sin(2 * Math.PI * f * t);

/** The end fades out from `fade` to `seconds`. */
export function mixer(name: string, seconds: number, fade: number) {
  const n = Math.round(RATE * seconds);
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
  function save() {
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
      const end = Math.min(1, Math.max(0, (seconds - i / RATE) / (seconds - fade + 0.2)));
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
  return { add, noise, save };
}
