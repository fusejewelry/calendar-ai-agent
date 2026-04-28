import assert from "node:assert/strict";
import test from "node:test";
import { dedupeCandidates, matchReasonFor } from "../src/dedupe/dedupe.ts";

test("matches duplicates by source message id", () => {
  const reason = matchReasonFor(
    { id: "a", title: "Dentist", startAt: null, confidence: 0.8, sourceMessageIds: ["msg_1"] },
    { id: "b", title: "Something else", startAt: null, confidence: 0.9, sourceMessageIds: ["msg_1"] }
  );
  assert.equal(reason, "message_id");
});

test("matches exact normalized title and date", () => {
  const reason = matchReasonFor(
    { id: "a", title: "The Dentist Appointment", startAt: "2026-05-04T14:00:00.000Z", confidence: 0.8, sourceMessageIds: ["a"] },
    { id: "b", title: "Dentist appointment!", startAt: "2026-05-04T16:00:00.000Z", confidence: 0.9, sourceMessageIds: ["b"] }
  );
  assert.equal(reason, "normalized_title_date");
});

test("matches fuzzy title with nearby time", () => {
  const reason = matchReasonFor(
    { id: "a", title: "School parent teacher conference", startAt: "2026-05-04T14:00:00.000Z", confidence: 0.8, sourceMessageIds: ["a"] },
    { id: "b", title: "Parent teacher meeting", startAt: "2026-05-04T15:00:00.000Z", confidence: 0.9, sourceMessageIds: ["b"] }
  );
  assert.equal(reason, "fuzzy_title_time");
});

test("keeps strongest candidate as winner", () => {
  const results = dedupeCandidates([
    { id: "a", title: "Dentist", startAt: "2026-05-04T14:00:00.000Z", confidence: 0.7, sourceMessageIds: ["msg_1"] },
    { id: "b", title: "Dentist", startAt: "2026-05-04T14:30:00.000Z", confidence: 0.9, sourceMessageIds: ["msg_2"] }
  ]);

  assert.equal(results.length, 1);
  assert.equal(results[0].winner.id, "b");
  assert.deepEqual(results[0].duplicates.map((candidate) => candidate.id), ["a"]);
});
