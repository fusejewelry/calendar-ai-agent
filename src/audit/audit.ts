export interface AuditEvent {
  householdId: string;
  actorUserId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}

export function redactAuditMetadata(metadata: Record<string, unknown> = {}): Record<string, unknown> {
  const redacted: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (/token|secret|authorization|password/i.test(key)) {
      redacted[key] = "[REDACTED]";
    } else {
      redacted[key] = value;
    }
  }
  return redacted;
}

export function buildAuditEvent(event: AuditEvent): AuditEvent {
  return {
    ...event,
    metadata: redactAuditMetadata(event.metadata)
  };
}
