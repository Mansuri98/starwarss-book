// Makes the soundtrack from scratch, in time with the picture: a ceramic clink for every
// landing, air for the light sweep, and a soft chord. No samples, so no licences to check.
import { mixer, RATE, sine } from "./mixer.ts";
import { FADE, landing, pour, SECONDS, SWEEP, TAGLINE, TITLES } from "../src/timing.ts";
import { THEMES } from "../src/themes.ts";

for (const [name, title] of Object.entries(TITLES)) {
  const { add, noise, save } = mixer(name, SECONDS, FADE);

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

  save();
}
