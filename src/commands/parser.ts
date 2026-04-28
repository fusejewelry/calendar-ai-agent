import type { Actor, ParsedCommand } from "../types.ts";

const APPROVE = new Set(["yes", "add", "approve"]);
const REJECT = new Set(["no", "skip", "ignore"]);
const EDIT_FIELDS = new Set(["title", "date", "time", "end", "location", "calendar"]);

export function inferActor(rawText: string, explicitActor?: Actor): Actor {
  if (explicitActor) return explicitActor;
  const lowered = rawText.toLowerCase();
  if (lowered.includes("aasim")) return "aasim";
  if (lowered.includes("peenaz")) return "peenaz";
  return "unknown";
}

export function parseWhatsAppCommand(rawText: string, actor?: Actor): ParsedCommand {
  const text = rawText.trim().replace(/\s+/g, " ");
  const lowered = text.toLowerCase();
  const tokens = lowered.split(" ");
  const base = {
    candidateIds: [],
    digestIndexes: [],
    patch: {},
    actor: inferActor(text, actor),
    rawText
  };

  if (!text) return { intent: "unknown", ...base };
  if (lowered === "help") return { intent: "help", ...base };
  if (lowered === "rescan") return { intent: "rescan", ...base };
  if (lowered === "all yes" || lowered === "approve all") {
    return { intent: "approve_all", ...base };
  }

  if (tokens.length === 2 && APPROVE.has(tokens[0]) && isPositiveInt(tokens[1])) {
    return { intent: "approve", ...base, digestIndexes: [Number(tokens[1])] };
  }
  if (tokens.length === 2 && REJECT.has(tokens[0]) && isPositiveInt(tokens[1])) {
    return { intent: "reject", ...base, digestIndexes: [Number(tokens[1])] };
  }
  if (tokens.length === 2 && tokens[0] === "details" && isPositiveInt(tokens[1])) {
    return { intent: "details", ...base, digestIndexes: [Number(tokens[1])] };
  }
  if (tokens.length === 2 && tokens[0] === "source" && isPositiveInt(tokens[1])) {
    return { intent: "source", ...base, digestIndexes: [Number(tokens[1])] };
  }
  if (tokens.length >= 3 && tokens[0] === "who" && isPositiveInt(tokens[1])) {
    const assignee = text.split(" ").slice(2).join(" ").trim();
    const normalized = assignee.toLowerCase();
    if (["both", "aasim", "peenaz"].includes(normalized)) {
      return {
        intent: "assign_attendee",
        ...base,
        digestIndexes: [Number(tokens[1])],
        patch: { who: normalized }
      };
    }
  }
  if (tokens.length >= 4 && tokens[0] === "edit" && isPositiveInt(tokens[1])) {
    const field = tokens[2];
    if (!EDIT_FIELDS.has(field)) return { intent: "unknown", ...base };
    const originalParts = text.split(" ");
    const value = originalParts.slice(3).join(" ").trim();
    if (!value) return { intent: "unknown", ...base };
    return {
      intent: "edit",
      ...base,
      digestIndexes: [Number(tokens[1])],
      patch: { [field]: value }
    };
  }

  return { intent: "unknown", ...base };
}

function isPositiveInt(value: string): boolean {
  return /^[1-9]\d*$/.test(value);
}
