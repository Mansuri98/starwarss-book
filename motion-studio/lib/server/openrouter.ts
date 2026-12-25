import "server-only";
import { z } from "zod";
import { buildPrompt } from "../moves";
import type { Shot } from "../types";
import type { Env } from "./env";

type Config = Pick<Env, "openRouterKey" | "openRouterBase" | "model">;

const jobSchema = z.object({
  id: z.string(),
  polling_url: z.string(),
  status: z.string(),
  status_detail: z.string().nullish(),
  progress: z.number().nullish(),
  error: z.string().nullish(),
  unsigned_urls: z.array(z.string()).nullish(),
  urls: z.array(z.string()).nullish(),
  expires_at: z.number().nullish(),
  usage: z.object({ cost: z.number().nullish() }).nullish(),
});
export type VideoJob = z.infer<typeof jobSchema>;

export class ProviderError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** False when we cannot tell if the job started, so it may still be charged. */
    readonly surelyNotBilled: boolean,
  ) {
    super(message);
  }
}

const FRIENDLY: Record<number, string> = {
  401: "OpenRouter rejected the API key. Check OPENROUTER_API_KEY.",
  402: "The OpenRouter account is out of credits. Top it up and try again.",
  404: "OpenRouter does not offer this video model right now.",
  413: "The image is too large for the video model. Try a smaller one.",
  429: "The video model is busy. Wait a minute and try again.",
};

async function errorFrom(res: Response) {
  const body = await res.json().catch(() => null);
  const detail = typeof body?.error?.message === "string" ? body.error.message.slice(0, 300) : "";
  const message = FRIENDLY[res.status] ?? (detail || `The video service answered with an error (${res.status}).`);
  return new ProviderError(message, res.status, res.status < 500);
}

/**
 * Jobs live on regional OpenRouter hosts and must be polled at the URL we are given.
 * The API key goes along, so only ever send it to OpenRouter itself.
 */
export function assertTrusted(url: string, base: string) {
  const target = new URL(url);
  const home = new URL(base);
  const sameOrigin = target.origin === home.origin;
  const openRouter =
    target.protocol === "https:" && (target.hostname === "openrouter.ai" || target.hostname.endsWith(".openrouter.ai"));
  if (!sameOrigin && !openRouter) throw new ProviderError("Unexpected video host.", 502, false);
  return target.toString();
}

export async function submitJob(cfg: Config, shot: Shot, imageUrl: string | null): Promise<VideoJob> {
  let res: Response;
  try {
    res = await fetch(`${cfg.openRouterBase}/videos`, {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.openRouterKey}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(50_000),
      body: JSON.stringify({
        model: cfg.model,
        prompt: buildPrompt(shot.prompt, shot.move),
        duration: shot.duration,
        resolution: shot.resolution,
        aspect_ratio: shot.aspect,
        generate_audio: shot.audio,
        ...(imageUrl && {
          frame_images: [{ type: "image_url", image_url: { url: imageUrl }, frame_type: "first_frame" }],
        }),
      }),
    });
  } catch {
    throw new ProviderError("The video service did not answer. Check your OpenRouter activity before trying again.", 504, false);
  }
  if (!res.ok) throw await errorFrom(res);
  const job = jobSchema.safeParse(await res.json().catch(() => null));
  if (!job.success) throw new ProviderError("The video service sent an unexpected answer.", 502, false);
  return job.data;
}

export async function getJob(cfg: Config, pollingUrl: string): Promise<VideoJob> {
  const res = await fetch(assertTrusted(pollingUrl, cfg.openRouterBase), {
    headers: { Authorization: `Bearer ${cfg.openRouterKey}` },
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw await errorFrom(res);
  return jobSchema.parse(await res.json());
}

export async function downloadVideo(cfg: Config, job: VideoJob): Promise<Blob> {
  const url = job.unsigned_urls?.[0] ?? `${cfg.openRouterBase}/videos/${encodeURIComponent(job.id)}/content?index=0`;
  const res = await fetch(assertTrusted(url, cfg.openRouterBase), {
    headers: { Authorization: `Bearer ${cfg.openRouterKey}` },
    cache: "no-store",
    signal: AbortSignal.timeout(200_000),
  });
  if (!res.ok) throw await errorFrom(res);
  return new Blob([await res.arrayBuffer()], { type: "video/mp4" });
}
