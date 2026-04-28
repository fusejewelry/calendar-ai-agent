import type { ExtractedEvent, RawMessageInput, ValidatedCandidate } from "../types.ts";
import { buildDedupeKey, normalizeTitle } from "../dedupe/normalize.ts";

export interface ExtractionValidationResult {
  candidates: ValidatedCandidate[];
  rejected: Array<{ reason: string; payload: unknown }>;
}

export function parseExtractionJson(rawJson: string): unknown {
  try {
    return JSON.parse(rawJson);
  } catch {
    throw new Error("Extraction response was not valid JSON");
  }
}

export function validateExtractionPayload(payload: unknown, messages: RawMessageInput[]): ExtractionValidationResult {
  const rejected: ExtractionValidationResult["rejected"] = [];
  const candidates: ValidatedCandidate[] = [];
  const messageMap = new Map(messages.map((message) => [message.id, message]));

  if (!isRecord(payload) || !Array.isArray(payload.events)) {
    return { candidates, rejected: [{ reason: "payload_missing_events_array", payload }] };
  }

  for (const event of payload.events) {
    if (!isExtractedEventShape(event)) {
      rejected.push({ reason: "invalid_event_shape", payload: event });
      continue;
    }
    const evidence = event.evidence.filter((item) => {
      const source = messageMap.get(item.raw_message_id);
      return source && item.quote.trim().length > 0 && sourceTextIncludes(source, item.quote);
    });
    if (evidence.length === 0) {
      rejected.push({ reason: "missing_or_unverifiable_evidence", payload: event });
      continue;
    }

    const startAt = validIsoOrNull(event.start_at);
    const endAt = validIsoOrNull(event.end_at);
    let confidence = clamp(event.confidence, 0, 1);
    if (!startAt || !hasUsableTime(startAt)) confidence = Math.min(confidence, 0.7);
    if (!event.title.trim()) {
      rejected.push({ reason: "missing_title", payload: event });
      continue;
    }

    const normalizedTitle = normalizeTitle(event.title);
    const normalizedDate = startAt ? startAt.slice(0, 10) : null;
    candidates.push({
      title: event.title.trim(),
      description: event.description?.trim() || null,
      startAt,
      endAt,
      timezone: event.timezone?.trim() || "America/Chicago",
      location: event.location?.trim() || null,
      attendees: Array.isArray(event.attendees) ? event.attendees.map((a) => a.trim()).filter(Boolean) : [],
      confidence,
      requiresConfirmation: true,
      evidence,
      normalizedTitle,
      normalizedDate,
      dedupeKey: buildDedupeKey(normalizedTitle, normalizedDate),
      extractionPayload: { ...event, requires_confirmation: true, confidence }
    });
  }

  return { candidates, rejected };
}

function isExtractedEventShape(value: unknown): value is ExtractedEvent {
  return (
    isRecord(value) &&
    typeof value.title === "string" &&
    typeof value.confidence === "number" &&
    Array.isArray(value.evidence)
  );
}

function sourceTextIncludes(message: RawMessageInput, quote: string): boolean {
  const haystack = `${message.subject ?? ""}\n${message.bodyText ?? ""}`.toLowerCase();
  return haystack.includes(quote.trim().toLowerCase());
}

function validIsoOrNull(value: unknown): string | null {
  if (typeof value !== "string" || value.trim() === "") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function hasUsableTime(iso: string): boolean {
  const date = new Date(iso);
  return date.getUTCHours() !== 0 || date.getUTCMinutes() !== 0 || date.getUTCSeconds() !== 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
