import type { CandidateForDedupe, DedupeResult } from "../types.ts";
import { buildDedupeKey, minutesBetween, normalizeTitle, titleSimilarity } from "./normalize.ts";

export function dedupeCandidates(candidates: CandidateForDedupe[]): DedupeResult[] {
  const remaining = [...candidates];
  const results: DedupeResult[] = [];

  while (remaining.length > 0) {
    const current = remaining.shift()!;
    const duplicates: CandidateForDedupe[] = [];
    let reason: DedupeResult["reason"] = "none";

    for (let index = remaining.length - 1; index >= 0; index -= 1) {
      const other = remaining[index];
      const matchReason = matchReasonFor(current, other);
      if (matchReason !== "none") {
        duplicates.push(other);
        remaining.splice(index, 1);
        if (reason === "none") reason = matchReason;
      }
    }

    const group = [current, ...duplicates].sort((a, b) => b.confidence - a.confidence);
    results.push({ winner: group[0], duplicates: group.slice(1), reason });
  }

  return results;
}

export function matchReasonFor(a: CandidateForDedupe, b: CandidateForDedupe): DedupeResult["reason"] {
  if (a.sourceMessageIds.some((id) => b.sourceMessageIds.includes(id))) return "message_id";
  const aDate = a.startAt?.slice(0, 10) ?? null;
  const bDate = b.startAt?.slice(0, 10) ?? null;
  if (buildDedupeKey(normalizeTitle(a.title), aDate) === buildDedupeKey(normalizeTitle(b.title), bDate)) {
    return "normalized_title_date";
  }
  if (a.startAt && b.startAt && minutesBetween(a.startAt, b.startAt) <= 90 && titleSimilarity(a.title, b.title) >= 0.4) {
    return "fuzzy_title_time";
  }
  return "none";
}
