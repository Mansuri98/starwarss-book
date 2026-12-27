// The Sip Society soundtrack: air as the lines gather, a soft landing, one warm wooden note per letter.
import { GATHERED, LAND, LEAVE, pop, RIPPLE, SHINE, SIP_SECONDS } from "../src/sip/timing.ts";
import { mixer, sine } from "./mixer.ts";

const { add, noise, save } = mixer("SipSociety", SIP_SECONDS, 5.7);

let air = 0;
add(0, GATHERED + 0.3, 0, (t) => {
  const k = t / (GATHERED + 0.3);
  const open = Math.sin(Math.PI * k ** 1.3) ** 1.5;
  air += (0.02 + 0.14 * open) * (noise() - air);
  return 0.5 * air * open;
});
const wood = (at: number, f: number, gain: number, pan: number) =>
  add(at, 1.6, pan, (t) => gain * (sine(f, t) * Math.exp(-t * 5.5) + 0.35 * sine(f * 3.93, t) * Math.exp(-t * 18) + 0.12 * noise() * Math.exp(-t * 260)));

wood(GATHERED - 0.05, 293.66, 0.2, 0);
let hop = 0;
add(LEAVE, LAND - LEAVE, 0, (t) => {
  hop += (2 * Math.PI * (260 + 380 * Math.sin((Math.PI * t) / (LAND - LEAVE)))) / 48000;
  return 0.07 * Math.sin(hop) * Math.sin((Math.PI * t) / (LAND - LEAVE));
});
add(LAND, 0.5, 0, (t) => 0.6 * Math.sin(2 * Math.PI * (58 * t + 3 * (1 - Math.exp(-t * 28)))) * Math.exp(-t * 11));

[293.66, 369.99, 440, 493.88, 587.33, 739.99, 880, 987.77, 1174.66].forEach((f, i) => wood(pop(i), f, 0.13, i % 2 ? 0.45 : -0.45));
[146.83, 220, 293.66, 369.99, 493.88].forEach((f, i) =>
  add(LAND + 0.5, SIP_SECONDS, i % 2 ? 0.5 : -0.5, (t) => 0.045 * (sine(f, t) + 0.5 * sine(f * 1.003, t)) * Math.min(1, t / 0.6) * Math.exp(-t * 0.4)));

let shine = 0;
add(SHINE, 1.5, 0, (t) => {
  const open = Math.sin((Math.PI * t) / 1.5) ** 2;
  shine += 0.12 * open * (noise() - shine);
  return 0.14 * shine * open;
});
wood(RIPPLE + 0.2, 1174.66, 0.05, -0.3);
wood(RIPPLE + 0.36, 1479.98, 0.05, 0.3);
save();
