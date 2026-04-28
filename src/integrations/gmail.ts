import { createHash } from "node:crypto";

export interface GmailMessageRecord {
  provider: "gmail";
  providerMessageId: string;
  threadId?: string | null;
  sender?: string | null;
  recipients: string[];
  subject?: string | null;
  snippet?: string | null;
  bodyText?: string | null;
  receivedAt: string;
  payloadHash: string;
  metadata: Record<string, unknown>;
}

export function buildGmailQuery(after?: Date): string {
  const base = ["newer_than:14d", "-category:promotions", "-category:social"];
  if (after) base.push(`after:${Math.floor(after.getTime() / 1000)}`);
  return base.join(" ");
}

export function normalizeGmailMessage(input: Omit<GmailMessageRecord, "provider" | "payloadHash">): GmailMessageRecord {
  const stablePayload = JSON.stringify({
    providerMessageId: input.providerMessageId,
    subject: input.subject,
    snippet: input.snippet,
    bodyText: input.bodyText,
    receivedAt: input.receivedAt
  });
  return {
    ...input,
    provider: "gmail",
    payloadHash: createHash("sha256").update(stablePayload).digest("hex")
  };
}
