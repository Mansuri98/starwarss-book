import "server-only";

const REQUIRED = [
  "OPENROUTER_API_KEY",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SECRET_KEY",
] as const;

export function readEnv() {
  const missing = REQUIRED.filter((k) => !process.env[k]?.trim());
  if (missing.length > 0) {
    if (missing.length < REQUIRED.length) {
      console.warn(`Running in draft mode. Still missing: ${missing.join(", ")}`);
    }
    return null;
  }
  const limit = Number(process.env.DAILY_LIMIT_USD || "5");
  return {
    openRouterKey: process.env.OPENROUTER_API_KEY!.trim(),
    openRouterBase: (process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1").replace(/\/$/, ""),
    model: process.env.OPENROUTER_VIDEO_MODEL || "alibaba/happywan",
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL!.trim(),
    supabasePublishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!.trim(),
    supabaseSecretKey: process.env.SUPABASE_SECRET_KEY!.trim(),
    allowedEmails: process.env.ALLOWED_EMAILS ?? "",
    dailyLimitUsd: Number.isFinite(limit) && limit >= 0 ? limit : 5,
  };
}
export type Env = NonNullable<ReturnType<typeof readEnv>>;

export function mayGenerate(allowed: string, email: string | undefined) {
  const list = allowed.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return list.includes("*") || (!!email && list.includes(email.toLowerCase()));
}
