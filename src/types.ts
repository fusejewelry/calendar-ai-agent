export type Actor = "aasim" | "peenaz" | "unknown";

export type CommandIntent =
  | "approve"
  | "reject"
  | "approve_all"
  | "edit"
  | "details"
  | "source"
  | "assign_attendee"
  | "rescan"
  | "help"
  | "unknown";

export interface ParsedCommand {
  intent: CommandIntent;
  candidateIds: string[];
  digestIndexes: number[];
  patch: Record<string, unknown>;
  actor: Actor;
  rawText: string;
}

export interface RawMessageInput {
  id: string;
  provider: "gmail" | "whatsapp" | "sms";
  providerMessageId: string;
  receivedAt: string;
  subject?: string | null;
  bodyText?: string | null;
}

export interface ExtractedEvent {
  title: string;
  description?: string | null;
  start_at?: string | null;
  end_at?: string | null;
  timezone?: string | null;
  location?: string | null;
  attendees?: string[];
  confidence: number;
  requires_confirmation?: boolean;
  evidence: Array<{
    raw_message_id: string;
    quote: string;
  }>;
}

export interface ValidatedCandidate {
  title: string;
  description: string | null;
  startAt: string | null;
  endAt: string | null;
  timezone: string;
  location: string | null;
  attendees: string[];
  confidence: number;
  requiresConfirmation: true;
  evidence: ExtractedEvent["evidence"];
  normalizedTitle: string;
  normalizedDate: string | null;
  dedupeKey: string | null;
  extractionPayload: ExtractedEvent;
}

export interface CandidateForDedupe {
  id: string;
  title: string;
  startAt: string | null;
  endAt?: string | null;
  confidence: number;
  sourceMessageIds: string[];
}

export interface DedupeResult {
  winner: CandidateForDedupe;
  duplicates: CandidateForDedupe[];
  reason: "message_id" | "normalized_title_date" | "fuzzy_title_time" | "none";
}

export interface ApprovalCandidate {
  id: string;
  status: "pending" | "approved" | "rejected" | "inserted" | "duplicate";
  calendarEventId?: string | null;
  requiresConfirmation: boolean;
}

export interface ApprovalResult {
  changed: boolean;
  candidate: ApprovalCandidate;
  action: "approved" | "noop";
}
