import { NextResponse } from "next/server";
import { readEnv } from "@/lib/server/env";
import { userClient } from "@/lib/server/supabase";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const env = readEnv();
  const code = url.searchParams.get("code");
  if (env && code) {
    const { error } = await (await userClient(env)).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/", url.origin));
  }
  return NextResponse.redirect(new URL("/?signin=failed", url.origin));
}
