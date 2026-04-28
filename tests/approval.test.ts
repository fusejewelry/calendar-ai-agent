import assert from "node:assert/strict";
import test from "node:test";
import { approveCandidate, assertCalendarInsertAllowed } from "../src/approvals/approvalService.ts";

test("approves pending candidates exactly once", () => {
  const first = approveCandidate({
    id: "candidate_1",
    status: "pending",
    requiresConfirmation: true
  });
  assert.equal(first.changed, true);
  assert.equal(first.candidate.status, "approved");

  const second = approveCandidate(first.candidate);
  assert.equal(second.changed, false);
  assert.equal(second.action, "noop");
});

test("blocks approval of rejected and duplicate candidates", () => {
  assert.throws(
    () =>
      approveCandidate({
        id: "candidate_1",
        status: "rejected",
        requiresConfirmation: true
      }),
    /Cannot approve/
  );
});

test("calendar insertion requires approved candidate with no existing event", () => {
  assert.throws(
    () =>
      assertCalendarInsertAllowed({
        id: "candidate_1",
        status: "pending",
        requiresConfirmation: true
      }),
    /requires an approved candidate/
  );

  assert.throws(
    () =>
      assertCalendarInsertAllowed({
        id: "candidate_1",
        status: "approved",
        requiresConfirmation: true,
        calendarEventId: "existing"
      }),
    /already has a calendar event/
  );

  assert.doesNotThrow(() =>
    assertCalendarInsertAllowed({
      id: "candidate_1",
      status: "approved",
      requiresConfirmation: true
    })
  );
});
