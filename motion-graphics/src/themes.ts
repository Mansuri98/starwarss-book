export type Theme = "enamel" | "cafe";

type Look = {
  /** Letter colours in landing order. */
  colors: string[];
  wall: string;
  /** Soft lights on the wall: x, y, radius (in 512ths), colour. */
  glows: [number, number, number, string][];
  table: string;
  tableOpacity: number;
  ink: string;
  /** Turns every O into a cup of coffee, in this colour. */
  cup?: string;
};

export const THEMES: Record<Theme, Look> = {
  enamel: {
    colors: ["#ff5f0a", "#ff5f0a", "#ff5f0a", "#067e8c", "#ff5f0a", "#efe0cb", "#ff5f0a"],
    wall: "#0a0607",
    glows: [[205, 400, 250, "214,74,14"], [345, 380, 210, "12,104,114"]],
    table: "#070405",
    tableOpacity: 0.7,
    ink: "#fbf1ea",
  },
  cafe: {
    colors: ["#5a1f0c"],
    wall: "#a8622f",
    glows: [[215, 400, 260, "255,214,160"], [340, 390, 200, "240,168,104"]],
    table: "#2a1109",
    tableOpacity: 0.66,
    ink: "#2a1109",
    cup: "#fff0dc",
  },
};
