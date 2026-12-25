import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { Env } from "./env";

/** Acts as the signed in visitor. */
export async function userClient(env: Env) {
  const jar = await cookies();
  return createServerClient(env.supabaseUrl, env.supabasePublishableKey, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) jar.set(name, value, options);
        } catch {
          // Server components cannot write cookies. proxy.ts refreshes the session instead.
        }
      },
    },
  });
}

/** Full access. Every query made with it must filter by user_id. */
export function adminClient(env: Env) {
  return createClient(env.supabaseUrl, env.supabaseSecretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
export type Admin = ReturnType<typeof adminClient>;

export async function currentUser(env: Env) {
  const { data } = await (await userClient(env)).auth.getUser();
  return data.user;
}
