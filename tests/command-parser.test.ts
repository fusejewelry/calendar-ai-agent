import assert from "node:assert/strict";
import test from "node:test";
import { parseWhatsAppCommand } from "../src/commands/parser.ts";

test("parses approval aliases with digest indexes", () => {
  for (const command of ["yes 1", "add 1", "approve 1"]) {
    assert.deepEqual(parseWhatsAppCommand(command, "aasim"), {
      intent: "approve",
      candidateIds: [],
      digestIndexes: [1],
      patch: {},
      actor: "aasim",
      rawText: command
    });
  }
});

test("parses rejection aliases", () => {
  assert.equal(parseWhatsAppCommand("skip 2").intent, "reject");
  assert.deepEqual(parseWhatsAppCommand("ignore 2").digestIndexes, [2]);
});

test("parses approve all commands", () => {
  assert.equal(parseWhatsAppCommand("all yes").intent, "approve_all");
  assert.equal(parseWhatsAppCommand("approve all").intent, "approve_all");
});

test("parses edits without losing the original value casing", () => {
  const parsed = parseWhatsAppCommand("edit 1 location North Clinic Room 4");
  assert.equal(parsed.intent, "edit");
  assert.deepEqual(parsed.digestIndexes, [1]);
  assert.deepEqual(parsed.patch, { location: "North Clinic Room 4" });
});

test("parses details, source, attendee assignment, rescan, and help", () => {
  assert.equal(parseWhatsAppCommand("details 3").intent, "details");
  assert.equal(parseWhatsAppCommand("source 3").intent, "source");
  assert.deepEqual(parseWhatsAppCommand("who 3 both").patch, { who: "both" });
  assert.equal(parseWhatsAppCommand("rescan").intent, "rescan");
  assert.equal(parseWhatsAppCommand("help").intent, "help");
});

test("rejects malformed or zero indexes", () => {
  assert.equal(parseWhatsAppCommand("yes 0").intent, "unknown");
  assert.equal(parseWhatsAppCommand("edit 1 title").intent, "unknown");
  assert.equal(parseWhatsAppCommand("approve one").intent, "unknown");
});
