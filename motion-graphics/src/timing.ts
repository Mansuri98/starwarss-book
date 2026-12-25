import type { Theme } from "./themes.ts";

export type TitleSpec = {
  /** Each entry is its own row of letters in the vertical version. */
  reel: string[];
  wide: string[];
  /** Leave empty for none. */
  tagline: string;
  theme: Theme;
};

// Add or change titles here. Each one gets a vertical and a wide video.
export const TITLES: Record<string, TitleSpec> = {
  Mansuri: { reel: ["MAN", "SURI"], wide: ["MANSURI"], tagline: "", theme: "enamel" },
  Floomi: { reel: ["FLO", "OMI"], wide: ["FLOOMI"], tagline: "", theme: "cafe" },
};

export const FPS = 30;
export const SECONDS = 6.5;
export const FALL = 0.42;
export const SWEEP = 2.35;
export const TAGLINE = 3.1;
export const FADE = 6.0;

/** The second when letter i touches down. */
export const landing = (i: number) => 0.62 + i * 0.19;
/** The second when coffee starts to fill cup n. */
export const pour = (n: number) => 2.15 + n * 0.22;
