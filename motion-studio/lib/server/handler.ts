import "server-only";
import type { User } from "@supabase/supabase-js";
import { type Env, readEnv } from "./env";
import { HttpError } from "./generations";
import { type Admin, adminClient, currentUser } from "./supabase";

/** Shared wrapper: signed in users only, and no internal error text leaves the server. */
export async function withUser(run: (ctx: { env: Env; db: Admin; user: User }) => Promise<Response>) {
  try {
    const env = readEnv();
    if (!env) throw new HttpError(503, "Video generation is not set up on this site.");
    const user = await currentUser(env);
    if (!user) throw new HttpError(401, "Sign in to continue.");
    return await run({ env, db: adminClient(env), user });
  } catch (e) {
    if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
    console.error(e);
    return Response.json({ error: "Something broke on our side. Try again in a moment." }, { status: 500 });
  }
}
