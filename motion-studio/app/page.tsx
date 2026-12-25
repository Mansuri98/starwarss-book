import { Studio } from "@/components/Studio";
import { readEnv } from "@/lib/server/env";
import { currentUser } from "@/lib/server/supabase";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ signin?: string }> }) {
  const env = readEnv();
  const user = env ? await currentUser(env) : null;
  return (
    <Studio
      live={env && { url: env.supabaseUrl, key: env.supabasePublishableKey }}
      user={user && { id: user.id, email: user.email ?? "" }}
      signInFailed={(await searchParams).signin === "failed"}
    />
  );
}
