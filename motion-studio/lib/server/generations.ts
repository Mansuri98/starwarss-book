import "server-only";
import { estimateUsd } from "../pricing";
import type { CreateInput, Project, Status } from "../types";
import type { Env } from "./env";
import { downloadVideo, getJob, ProviderError, submitJob, type VideoJob } from "./openrouter";
import type { Admin } from "./supabase";

export const MAX_ACTIVE = 2;
const SIGNED_SECONDS = 60 * 60 * 6;
const STALE_MS = 6 * 60 * 1000;

type Row = {
  id: string;
  user_id: string;
  mode: Project["mode"];
  prompt: string;
  move: Project["move"];
  aspect: Project["aspect"];
  resolution: Project["resolution"];
  duration: number;
  audio: boolean;
  image_path: string | null;
  status: Status;
  progress: number | null;
  polling_url: string | null;
  video_path: string | null;
  provider_url: string | null;
  provider_url_expires_at: string | null;
  error: string | null;
  cost_usd: number | null;
  created_at: string;
  updated_at: string;
};

export class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

function must<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

async function toProjects(db: Admin, rows: Row[]): Promise<Project[]> {
  const paths = rows.flatMap((r) => (r.video_path ? [r.video_path] : []));
  const signed = new Map<string, string>();
  if (paths.length > 0) {
    for (const s of must(await db.storage.from("videos").createSignedUrls(paths, SIGNED_SECONDS)) ?? []) {
      if (s.path && s.signedUrl) signed.set(s.path, s.signedUrl);
    }
  }
  return rows.map((r) => {
    const stored = r.video_path ? (signed.get(r.video_path) ?? null) : null;
    const url = stored ?? r.provider_url;
    return {
      id: r.id,
      mode: r.mode,
      prompt: r.prompt,
      move: r.move,
      aspect: r.aspect,
      resolution: r.resolution,
      duration: r.duration,
      audio: r.audio,
      status: r.status,
      progress: r.progress,
      error: r.error,
      videoUrl: url,
      downloadUrl: stored ? `${stored}&download=lacquer-${r.id.slice(0, 8)}.mp4` : url,
      availableUntil: stored ? null : r.provider_url_expires_at,
      costUsd: r.cost_usd,
      createdAt: r.created_at,
    };
  });
}

export async function listProjects(db: Admin, userId: string) {
  const rows = must(
    await db
      .from("generations")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(60),
  ) as Row[];
  return toProjects(db, rows);
}

async function findRow(db: Admin, userId: string, id: string) {
  const row = must(
    await db.from("generations").select("*").eq("id", id).eq("user_id", userId).is("deleted_at", null).maybeSingle(),
  ) as Row | null;
  if (!row) throw new HttpError(404, "This video no longer exists.");
  return row;
}

async function patch(db: Admin, row: Row, values: Partial<Row>) {
  const updated = must(
    await db
      .from("generations")
      .update({ ...values, updated_at: new Date().toISOString() })
      .eq("id", row.id)
      .eq("user_id", row.user_id)
      .select("*")
      .single(),
  );
  return updated as Row;
}

export async function createProject(env: Env, db: Admin, userId: string, input: CreateInput) {
  if (input.mode === "image" && !input.imagePath?.startsWith(`${userId}/`)) {
    throw new HttpError(400, "Upload the image again.");
  }

  // Checks the limits and inserts the row in one locked step, so parallel requests cannot overspend.
  const { data: outcome, error } = await db.rpc("reserve_generation", {
    p_id: input.id,
    p_user: userId,
    p_mode: input.mode,
    p_prompt: input.prompt,
    p_move: input.move,
    p_aspect: input.aspect,
    p_resolution: input.resolution,
    p_duration: input.duration,
    p_audio: input.audio,
    p_image_path: input.mode === "image" ? input.imagePath : null,
    p_estimate: estimateUsd(input.resolution, input.duration),
    p_daily_limit: env.dailyLimitUsd,
    p_max_active: MAX_ACTIVE,
  });
  if (error) throw new Error(error.message);
  if (outcome === "busy") throw new HttpError(429, `You already have ${MAX_ACTIVE} videos rendering. Wait for one to finish.`);
  if (outcome === "limit") {
    throw new HttpError(429, `This would pass your daily limit of $${env.dailyLimitUsd}. Try a shorter clip or a lower resolution.`);
  }

  let row = await findRow(db, userId, input.id);
  if (outcome === "exists") return (await toProjects(db, [row]))[0];

  try {
    let imageUrl: string | null = null;
    if (row.image_path) {
      const signed = await db.storage.from("frames").createSignedUrl(row.image_path, 60 * 60 * 2);
      if (signed.error) throw new ProviderError("The image did not upload properly. Add it again.", 400, true);
      imageUrl = signed.data.signedUrl;
    }
    const job = await submitJob(env, input, imageUrl);
    row = await patch(db, row, { status: "queued", polling_url: job.polling_url });
  } catch (e) {
    if (!(e instanceof ProviderError)) throw e;
    row = await patch(db, row, {
      status: "failed",
      error: e.message,
      // With no recorded cost the estimate keeps counting towards today's limit.
      ...(e.surelyNotBilled && { cost_usd: 0 }),
    });
  }
  return (await toProjects(db, [row]))[0];
}

export async function refreshProject(env: Env, db: Admin, userId: string, id: string) {
  const row = await advance(env, db, await findRow(db, userId, id));
  return (await toProjects(db, [row]))[0];
}

async function advance(env: Env, db: Admin, row: Row): Promise<Row> {
  if (row.status === "done" || row.status === "failed") return row;
  const age = Date.now() - Date.parse(row.updated_at);

  if (!row.polling_url) {
    if (age < STALE_MS) return row;
    return patch(db, row, {
      status: "failed",
      error: "The request was interrupted. Check your OpenRouter activity before trying again.",
    });
  }
  // Another request is copying the file. Step in only if that one died.
  if (row.status === "saving" && age < STALE_MS) return row;

  let job: VideoJob;
  try {
    job = await getJob(env, row.polling_url);
  } catch (e) {
    if (e instanceof ProviderError && e.status === 404) {
      return patch(db, row, { status: "failed", error: "OpenRouter no longer has this job." });
    }
    return row; // A passing network problem. The next poll tries again.
  }

  if (job.status === "completed") return save(env, db, row, job);
  if (["failed", "cancelled", "expired"].includes(job.status)) {
    return patch(db, row, {
      status: "failed",
      error: job.error?.slice(0, 300) || "The model could not make this video. Try other words or another image.",
      cost_usd: job.usage?.cost ?? 0,
    });
  }
  const status: Status = job.status === "in_progress" ? "rendering" : "queued";
  const progress = job.progress == null ? null : Math.round(job.progress);
  if (status === row.status && progress === row.progress) return row;
  return patch(db, row, { status, progress });
}

async function save(env: Env, db: Admin, row: Row, job: VideoJob): Promise<Row> {
  // Compare and set: only one poll gets to copy the file.
  const claimed = must(
    await db
      .from("generations")
      .update({ status: "saving", progress: null, updated_at: new Date().toISOString() })
      .eq("id", row.id)
      .eq("status", row.status)
      .eq("updated_at", row.updated_at)
      .select("*"),
  ) as Row[];
  if (claimed.length === 0) return findRow(db, row.user_id, row.id);

  const cost = job.usage?.cost ?? null;
  const path = `${row.user_id}/${row.id}.mp4`;
  try {
    const file = await downloadVideo(env, job);
    must(await db.storage.from("videos").upload(path, file, { contentType: "video/mp4", upsert: true }));
    return await patch(db, row, { status: "done", video_path: path, cost_usd: cost });
  } catch (e) {
    console.error("Could not copy the video to storage", row.id, e);
    const url = job.urls?.[0];
    if (!url) {
      // Paid for and still at the provider: stay in "saving" and try again after the stale window.
      return findRow(db, row.user_id, row.id);
    }
    return patch(db, row, {
      status: "done",
      provider_url: url,
      provider_url_expires_at: job.expires_at ? new Date(job.expires_at * 1000).toISOString() : null,
      cost_usd: cost,
    });
  }
}

/** Keeps the row, because its cost still counts towards the daily limit. */
export async function deleteProject(db: Admin, userId: string, id: string) {
  const row = await findRow(db, userId, id);
  if (row.status !== "done" && row.status !== "failed") {
    throw new HttpError(409, "Wait until this video has finished, then delete it.");
  }
  if (row.video_path) must(await db.storage.from("videos").remove([row.video_path]));
  if (row.image_path) must(await db.storage.from("frames").remove([row.image_path]));
  must(
    await db
      .from("generations")
      .update({ deleted_at: new Date().toISOString(), prompt: "", image_path: null, video_path: null, provider_url: null })
      .eq("id", id)
      .eq("user_id", userId)
      .select("id"),
  );
}
