import type { Resolution } from "./types";

/** OpenRouter list prices for alibaba/happywan, USD per second. The real cost is saved with each video. */
export const USD_PER_SECOND: Record<Resolution, number> = { "480p": 0.05, "720p": 0.1, "1080p": 0.2 };

export function estimateUsd(resolution: Resolution, seconds: number) {
  return Math.round(USD_PER_SECOND[resolution] * seconds * 100) / 100;
}

export const formatUsd = (n: number) => `$${n.toFixed(2)}`;
