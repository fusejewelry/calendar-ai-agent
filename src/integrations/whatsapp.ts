import type { ParsedCommand } from "../types.ts";
import { parseWhatsAppCommand } from "../commands/parser.ts";

export interface WhatsAppInboundMessage {
  fromPhoneE164: string;
  text: string;
}

export function parseInboundWhatsApp(message: WhatsAppInboundMessage, knownActors: Record<string, "aasim" | "peenaz">): ParsedCommand {
  return parseWhatsAppCommand(message.text, knownActors[message.fromPhoneE164] ?? "unknown");
}

export interface WhatsAppDigest {
  toPhoneE164: string;
  body: string;
}

export function buildWhatsAppDigest(toPhoneE164: string, body: string): WhatsAppDigest {
  if (!/^\+\d{8,15}$/.test(toPhoneE164)) {
    throw new Error("WhatsApp recipient must be an E.164 phone number");
  }
  return { toPhoneE164, body };
}
