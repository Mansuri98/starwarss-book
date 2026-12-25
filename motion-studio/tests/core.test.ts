import { afterEach, describe, expect, it, vi } from "vitest";
import { buildPrompt, MOVE_IDS, poseAt } from "@/lib/moves";
import { estimateUsd } from "@/lib/pricing";
import { mayGenerate } from "@/lib/server/env";
import { assertTrusted, getJob, ProviderError, submitJob } from "@/lib/server/openrouter";
import { createSchema, nearestAspect, type Shot } from "@/lib/types";

const cfg = { openRouterKey: "k", openRouterBase: "https://openrouter.ai/api/v1", model: "alibaba/happywan" };
const shot: Shot = { mode: "text", prompt: "A red kite", move: "orbit", aspect: "9:16", resolution: "720p", duration: 5, audio: false };
const job = { id: "gen-vid-1", polling_url: "https://eu.openrouter.ai/api/v1/videos/gen-vid-1", status: "pending" };
const reply = (body: unknown, status = 200) => vi.stubGlobal("fetch", vi.fn(async () => Response.json(body, { status })));
afterEach(() => vi.unstubAllGlobals());

describe("moves", () => {
  it("gives finite camera values for every move", () => {
    for (const id of MOVE_IDS)
      for (const t of [-1, 0, 0.36, 0.5, 1, 2])
        for (const v of Object.values(poseAt(id, t, 5))) expect(Number.isFinite(v)).toBe(true);
  });
  it("adds the camera direction after the user's words", () => {
    expect(buildPrompt("  A red kite ", "pan")).toMatch(/^A red kite\n\nCamera: Smooth horizontal pan/);
    expect(buildPrompt("", "push")).toMatch(/^Camera: /);
  });
});

describe("input", () => {
  const id = "3f2b8c1e-6f0a-4f43-9f0b-2d8f1f6c9a10";
  it("needs an image in image mode and words in text mode", () => {
    expect(createSchema.safeParse({ ...shot, id, imagePath: null }).success).toBe(true);
    expect(createSchema.safeParse({ ...shot, id, prompt: "  ", imagePath: null }).success).toBe(false);
    expect(createSchema.safeParse({ ...shot, id, mode: "image", imagePath: null }).success).toBe(false);
    expect(createSchema.safeParse({ ...shot, id, duration: 46, imagePath: null }).success).toBe(false);
  });
  it("finds the closest frame shape", () => {
    expect(nearestAspect(4032, 3024)).toBe("4:3");
    expect(nearestAspect(1170, 2532)).toBe("9:16");
    expect(nearestAspect(3440, 1440)).toBe("21:9");
  });
  it("estimates cost without float dust", () => expect(estimateUsd("1080p", 7)).toBe(1.4));
});

describe("who may spend", () => {
  it("is closed until emails are listed", () => {
    expect(mayGenerate("", "a@b.co")).toBe(false);
    expect(mayGenerate("x@y.co, A@b.co", "a@B.co")).toBe(true);
    expect(mayGenerate("*", "a@b.co")).toBe(true);
    expect(mayGenerate("a@b.co", undefined)).toBe(false);
  });
});

describe("openrouter", () => {
  it("sends the documented request", async () => {
    reply(job, 202);
    await submitJob(cfg, { ...shot, mode: "image" }, "https://files.example/a.jpg");
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe("https://openrouter.ai/api/v1/videos");
    expect(JSON.parse(init!.body as string)).toMatchObject({
      model: "alibaba/happywan", duration: 5, resolution: "720p", aspect_ratio: "9:16", generate_audio: false,
      frame_images: [{ type: "image_url", image_url: { url: "https://files.example/a.jpg" }, frame_type: "first_frame" }],
    });
  });
  it("knows which failures were surely free", async () => {
    reply({ error: { message: "no credits" } }, 402);
    await expect(submitJob(cfg, shot, null)).rejects.toMatchObject({ surelyNotBilled: true, status: 402 });
    reply({}, 503);
    await expect(submitJob(cfg, shot, null)).rejects.toMatchObject({ surelyNotBilled: false });
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("reset"); }));
    await expect(submitJob(cfg, shot, null)).rejects.toMatchObject({ surelyNotBilled: false });
  });
  it("never sends the key anywhere but OpenRouter", async () => {
    expect(assertTrusted(job.polling_url, cfg.openRouterBase)).toBe(job.polling_url);
    for (const bad of ["https://evil.example/x", "http://openrouter.ai/x", "https://openrouter.ai.evil.example/x", "https://notopenrouter.ai/x"])
      expect(() => assertTrusted(bad, cfg.openRouterBase)).toThrow(ProviderError);
    reply(job);
    await expect(getJob(cfg, "https://evil.example/x")).rejects.toThrow(ProviderError);
    expect(fetch).not.toHaveBeenCalled();
  });
});
