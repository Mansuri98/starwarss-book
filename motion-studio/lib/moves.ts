export const MOVE_IDS = ["locked", "push", "pull", "orbit", "crane", "pan", "crash", "handheld"] as const;
export type MoveId = (typeof MOVE_IDS)[number];

/** Camera offsets from the resting shot. Angles in radians, lengths as a share of the camera distance. */
export type Pose = { dist: number; orbit: number; rise: number; pan: number; tilt: number; zoom: number; roll: number };
const REST: Pose = { dist: 1, orbit: 0, rise: 0, pan: 0, tilt: 0, zoom: 1, roll: 0 };

type Move = {
  label: string;
  /** Sent to the video model after the user's own words. */
  direction: string;
  pose: (t: number, seconds: number) => Partial<Pose>;
};

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const ease = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const MOVES: Record<MoveId, Move> = {
  locked: {
    label: "Locked",
    direction: "Locked off camera on a tripod. The frame does not move, only the subject does.",
    pose: () => ({}),
  },
  push: {
    label: "Push in",
    direction: "Slow, steady dolly push in towards the subject.",
    pose: (t) => ({ dist: lerp(1.1, 0.68, ease(t)) }),
  },
  pull: {
    label: "Pull out",
    direction: "Slow dolly pull back from the subject, revealing the surroundings.",
    pose: (t) => ({ dist: lerp(0.66, 1.12, ease(t)) }),
  },
  orbit: {
    label: "Orbit",
    direction: "Smooth orbit around the subject, keeping it centred in frame.",
    pose: (t) => ({ orbit: lerp(-0.6, 0.6, ease(t)) }),
  },
  crane: {
    label: "Crane up",
    direction: "Crane shot rising upwards while the camera tilts down to hold the subject.",
    pose: (t) => ({ rise: lerp(-0.06, 0.42, ease(t)) }),
  },
  pan: {
    label: "Pan",
    direction: "Smooth horizontal pan from left to right from a fixed position.",
    pose: (t) => ({ pan: lerp(0.2, -0.2, ease(t)) }),
  },
  crash: {
    label: "Zoom in",
    direction: "Hold for a beat, then a sudden, very fast crash zoom into the subject.",
    pose: (t) => ({ zoom: lerp(1, 1.9, 1 - Math.pow(1 - clamp((t - 0.35) / 0.22), 4)) }),
  },
  handheld: {
    label: "Handheld",
    direction: "Handheld camera with natural, subtle shake and small reframes.",
    pose: (t, s) => {
      const k = t * s;
      return {
        pan: 0.018 * Math.sin(k * 2.1) + 0.009 * Math.sin(k * 5.3 + 1),
        tilt: 0.014 * Math.sin(k * 2.7 + 2) + 0.007 * Math.sin(k * 6.1),
        roll: 0.012 * Math.sin(k * 1.6 + 0.5),
        dist: 0.95 + 0.02 * Math.sin(k * 0.9),
      };
    },
  },
};

export function poseAt(move: MoveId, t: number, seconds: number): Pose {
  return { ...REST, ...MOVES[move].pose(clamp(t), seconds) };
}

export function buildPrompt(prompt: string, move: MoveId) {
  const words = prompt.trim();
  const camera = `Camera: ${MOVES[move].direction}`;
  return words ? `${words}\n\n${camera}` : camera;
}
