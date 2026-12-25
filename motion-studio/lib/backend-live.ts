import type { SupabaseClient } from "@supabase/supabase-js";
import type { Backend } from "./backend";
import type { Project } from "./types";

export class RequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, init);
  } catch {
    throw new RequestError("No connection. Check your internet and try again.", 0);
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new RequestError(body?.error ?? "Something broke on our side. Try again in a moment.", res.status);
  return body as T;
}

export function liveBackend(supabase: SupabaseClient, userId: string): Backend {
  return {
    kind: "live",
    list: () => api<Project[]>("/api/generations"),
    refresh: (id) => api<Project>(`/api/generations/${id}`),
    remove: (id) => api<void>(`/api/generations/${id}`, { method: "DELETE" }),
    async create(id, shot, image) {
      let imagePath: string | null = null;
      if (shot.mode === "image" && image) {
        imagePath = `${userId}/${crypto.randomUUID()}.jpg`;
        const { error } = await supabase.storage.from("frames").upload(imagePath, image.blob, { contentType: "image/jpeg" });
        if (error) throw new RequestError("The image did not upload. Check your connection and try again.", 0);
      }
      return api<Project>("/api/generations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...shot, id, imagePath }),
      });
    },
  };
}
