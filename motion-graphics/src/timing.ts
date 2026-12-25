// Change the words here. Leave the tagline empty for none. Each line of the vertical version is its own row of letters.
export const TITLE = { reel: ["MAN", "SURI"], wide: ["MANSURI"], tagline: "" };

export const FPS = 30;
export const SECONDS = 6.5;
export const FALL = 0.42;
export const SWEEP = 2.35;
export const TAGLINE = 3.1;
export const FADE = 6.0;

/** The second when letter i touches down. */
export const landing = (i: number) => 0.62 + i * 0.19;
