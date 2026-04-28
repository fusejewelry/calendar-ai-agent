import type { ValidatedCandidate } from "../types.ts";

export function renderDailyDigest(candidates: ValidatedCandidate[]): string {
  if (candidates.length === 0) {
    return "No calendar candidates found today.";
  }
  const lines = ["Calendar candidates needing approval:"];
  candidates.forEach((candidate, index) => {
    const when = candidate.startAt ? new Date(candidate.startAt).toLocaleString("en-US", { timeZone: candidate.timezone }) : "date/time unclear";
    const location = candidate.location ? ` @ ${candidate.location}` : "";
    lines.push(`${index + 1}. ${candidate.title} - ${when}${location} (confidence ${candidate.confidence.toFixed(2)})`);
  });
  lines.push("Reply: yes 1, no 1, edit 1 time <value>, details 1, or approve all.");
  return lines.join("\n");
}
