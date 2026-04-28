import assert from "node:assert/strict";
import test from "node:test";
import { parseExtractionJson, validateExtractionPayload } from "../src/extraction/validator.ts";

const messages = [
  {
    id: "msg_1",
    provider: "gmail" as const,
    providerMessageId: "gmail_1",
    receivedAt: "2026-04-28T12:00:00.000Z",
    subject: "Dentist",
    bodyText: "Reminder: dentist appointment May 4 at 9 AM at North Clinic."
  }
];

test("rejects invalid JSON", () => {
  assert.throws(() => parseExtractionJson("{not-json"), /not valid JSON/);
});

test("accepts evidence-backed events and forces confirmation", () => {
  const result = validateExtractionPayload(
    {
      events: [
        {
          title: "Dentist appointment",
          start_at: "2026-05-04T14:00:00.000Z",
          end_at: null,
          timezone: "America/Chicago",
          location: "North Clinic",
          confidence: 0.99,
          requires_confirmation: false,
          evidence: [{ raw_message_id: "msg_1", quote: "dentist appointment May 4 at 9 AM" }]
        }
      ]
    },
    messages
  );

  assert.equal(result.rejected.length, 0);
  assert.equal(result.candidates.length, 1);
  assert.equal(result.candidates[0].requiresConfirmation, true);
  assert.equal(result.candidates[0].confidence, 0.99);
});

test("rejects events without verifiable evidence", () => {
  const result = validateExtractionPayload(
    {
      events: [
        {
          title: "Invented thing",
          confidence: 0.8,
          requires_confirmation: true,
          evidence: [{ raw_message_id: "msg_1", quote: "not in the message" }]
        }
      ]
    },
    messages
  );

  assert.equal(result.candidates.length, 0);
  assert.equal(result.rejected[0].reason, "missing_or_unverifiable_evidence");
});

test("clamps confidence when date or time is incomplete", () => {
  const result = validateExtractionPayload(
    {
      events: [
        {
          title: "Dentist appointment",
          start_at: "2026-05-04",
          confidence: 0.95,
          requires_confirmation: true,
          evidence: [{ raw_message_id: "msg_1", quote: "dentist appointment May 4 at 9 AM" }]
        }
      ]
    },
    messages
  );

  assert.equal(result.candidates[0].confidence, 0.7);
});
