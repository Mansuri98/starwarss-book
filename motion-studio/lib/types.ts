import { z } from "zod";
import { MOVE_IDS } from "./moves";

export const ASPECTS = ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"] as const;
export const RESOLUTIONS = ["480p", "720p", "1080p"] as const;
export const MIN_SECONDS = 2;
export const MAX_SECONDS = 45;
export const MAX_PROMPT = 2000;

export type Aspect = (typeof ASPECTS)[number];
export type Resolution = (typeof RESOLUTIONS)[number];

export const shotSchema = z.object({
  mode: z.enum(["image", "text"]),
  prompt: z.string().trim().max(MAX_PROMPT),
  move: z.enum(MOVE_IDS),
  aspect: z.enum(ASPECTS),
  resolution: z.enum(RESOLUTIONS),
  duration: z.number().int().min(MIN_SECONDS).max(MAX_SECONDS),
  audio: z.boolean(),
});
export type Shot = z.infer<typeof shotSchema>;

export const createSchema = shotSchema
  .extend({
    // Made by the browser, so a retried request can never start a second paid job.
    id: z.uuid(),
    imagePath: z.string().max(300).nullable(),
  })
  .refine((v) => v.mode === "text" || !!v.imagePath, { error: "Add an image first.", path: ["imagePath"] })
  .refine((v) => v.mode === "image" || v.prompt.length > 0, { error: "Describe the shot first.", path: ["prompt"] });
export type CreateInput = z.infer<typeof createSchema>;

export type Status = "submitting" | "queued" | "rendering" | "saving" | "done" | "failed";
export const isActive = (s: Status) => s !== "done" && s !== "failed";

export type Project = Shot & {
  id: string;
  status: Status;
  progress: number | null;
  error: string | null;
  videoUrl: string | null;
  downloadUrl: string | null;
  /** Set when the file could not be copied to storage and only the provider holds it. */
  availableUntil: string | null;
  costUsd: number | null;
  createdAt: string;
};

export function aspectRatio(a: Aspect) {
  const [w, h] = a.split(":").map(Number);
  return w / h;
}

export function nearestAspect(width: number, height: number): Aspect {
  const target = Math.log(width / height);
  return [...ASPECTS].sort(
    (a, b) => Math.abs(Math.log(aspectRatio(a)) - target) - Math.abs(Math.log(aspectRatio(b)) - target),
  )[0];
}
