import { assertCalendarInsertAllowed } from "../approvals/approvalService.ts";
import type { ApprovalCandidate, ValidatedCandidate } from "../types.ts";

export interface CalendarEventInsertInput {
  candidate: ApprovalCandidate & Pick<ValidatedCandidate, "title" | "description" | "startAt" | "endAt" | "timezone" | "location">;
  sharedCalendarId: string;
  metadata: Record<string, string>;
}

export interface CalendarGateway {
  insertApprovedEvent(input: CalendarEventInsertInput): Promise<{ calendarEventId: string }>;
}

export function buildCalendarInsertPayload(input: CalendarEventInsertInput): Record<string, unknown> {
  assertCalendarInsertAllowed(input.candidate);
  const startAt = input.candidate.startAt;
  if (!startAt) {
    throw new Error("Calendar insertion requires a start date after approval edits");
  }
  const start = new Date(startAt);
  const end = input.candidate.endAt ? new Date(input.candidate.endAt) : new Date(start.getTime() + 60 * 60 * 1000);
  return {
    calendarId: input.sharedCalendarId,
    requestBody: {
      summary: input.candidate.title,
      description: [input.candidate.description, `Calendar AI Agent metadata: ${JSON.stringify(input.metadata)}`].filter(Boolean).join("\n\n"),
      location: input.candidate.location ?? undefined,
      start: { dateTime: start.toISOString(), timeZone: input.candidate.timezone },
      end: { dateTime: end.toISOString(), timeZone: input.candidate.timezone },
      extendedProperties: { private: input.metadata }
    }
  };
}
