import type { ApprovalCandidate, ApprovalResult } from "../types.ts";

export function approveCandidate(candidate: ApprovalCandidate): ApprovalResult {
  if (candidate.status === "approved" || candidate.status === "inserted") {
    return { changed: false, candidate, action: "noop" };
  }
  if (candidate.status !== "pending") {
    throw new Error(`Cannot approve candidate in status ${candidate.status}`);
  }
  if (!candidate.requiresConfirmation) {
    throw new Error("MVP invariant failed: approval requires explicit confirmation");
  }
  return {
    changed: true,
    action: "approved",
    candidate: {
      ...candidate,
      status: "approved"
    }
  };
}

export function assertCalendarInsertAllowed(candidate: ApprovalCandidate): void {
  if (candidate.status !== "approved") {
    throw new Error("Calendar insertion requires an approved candidate");
  }
  if (!candidate.requiresConfirmation) {
    throw new Error("Calendar insertion blocked: candidate was not confirmation-gated");
  }
  if (candidate.calendarEventId) {
    throw new Error("Calendar insertion blocked: candidate already has a calendar event");
  }
}
