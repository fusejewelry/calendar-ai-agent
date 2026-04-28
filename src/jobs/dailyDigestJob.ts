import { renderDailyDigest } from "../digest/digest.ts";
import type { ValidatedCandidate } from "../types.ts";

export interface DailyDigestDependencies {
  syncSources(): Promise<void>;
  extractCandidates(): Promise<ValidatedCandidate[]>;
  deduplicate(): Promise<ValidatedCandidate[]>;
  sendDigest(body: string): Promise<void>;
}

export async function runDailyDigestJob(deps: DailyDigestDependencies): Promise<void> {
  await deps.syncSources();
  await deps.extractCandidates();
  const candidates = await deps.deduplicate();
  await deps.sendDigest(renderDailyDigest(candidates));
}

export const DAILY_DIGEST_CRON = "0 7 * * *";
export const DAILY_DIGEST_TIMEZONE = "America/Chicago";
