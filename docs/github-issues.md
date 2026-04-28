# Calendar AI Agent MVP Issues

Milestone requested: `Calendar AI Agent MVP`

The GitHub connector was not authorized in this session, so these issue bodies are ready to create once repository access is connected.

## 1. Backend bootstrap

Goal: Create the TypeScript/Fastify service foundation.

Acceptance criteria:
- TypeScript project scripts exist.
- Fastify health endpoint exists.
- Docker Compose includes Postgres.
- Local setup is documented.

Checklist:
- [ ] Add package scripts
- [ ] Add Fastify server
- [ ] Add Docker Compose
- [ ] Add README setup

Tests:
- Health route smoke test
- TypeScript build

Dependencies: None

Security notes: Do not require secrets for health checks.

## 2. Prisma schema

Goal: Implement household-scoped schema for users, sources, messages, candidates, approvals, and audit logs.

Acceptance criteria:
- Prisma schema includes required MVP tables.
- Initial migration is present.
- Tokens are encrypted binary fields, not plaintext.

Checklist:
- [ ] Add enums
- [ ] Add models
- [ ] Add indexes and uniqueness constraints
- [ ] Add migration

Tests:
- Prisma migration applies on Postgres

Dependencies: Backend bootstrap

Security notes: Scope every user-owned row to household where applicable.

## 3. Secure token storage

Goal: Store provider tokens encrypted at rest.

Acceptance criteria:
- AES-GCM helper exists.
- Token key length is validated.
- Audit logs redact token-like metadata.

Checklist:
- [ ] Add encryption helper
- [ ] Add decryption helper
- [ ] Add redaction helper

Tests:
- Round trip encryption/decryption
- Redaction of token keys

Dependencies: Prisma schema

Security notes: Never log token plaintext.

## 4. Google Calendar integration

Goal: Insert approved candidates into the shared Google Calendar.

Acceptance criteria:
- Calendar insertion refuses unapproved candidates.
- Default duration is applied when end time is missing.
- Metadata is attached to inserted events.

Checklist:
- [ ] Resolve shared calendar
- [ ] Build insert payload
- [ ] Persist calendar event ID
- [ ] Audit success/failure

Tests:
- Insertion guard tests
- Payload construction tests

Dependencies: Approval workflow, secure token storage

Security notes: Calendar API tokens must be encrypted at rest.

## 5. Gmail ingestion

Goal: Sync authorized Gmail messages for Aasim first.

Acceptance criteria:
- Gmail query excludes low-value categories.
- Messages normalize into raw message records.
- Sync cursor is stored.

Checklist:
- [ ] Build Gmail OAuth account flow
- [ ] Sync recent messages
- [ ] Normalize headers/body/snippet
- [ ] Persist cursor

Tests:
- Message normalization
- Payload hash stability

Dependencies: Secure token storage, message persistence

Security notes: Only ingest authorized accounts and avoid logging bodies.

## 6. Message persistence

Goal: Store raw source messages for auditability and extraction evidence.

Acceptance criteria:
- Provider message IDs are unique.
- Payload hashes are stored.
- Message status tracks extraction lifecycle.

Checklist:
- [ ] Upsert raw messages
- [ ] Store metadata
- [ ] Mark extraction status

Tests:
- Idempotent upsert
- Duplicate provider message handling

Dependencies: Prisma schema

Security notes: Treat message bodies as sensitive personal data.

## 7. Event extraction

Goal: Extract strict JSON event candidates from authorized messages.

Acceptance criteria:
- System prompt forbids invention.
- Invalid JSON is rejected.
- Missing evidence is rejected.
- All MVP candidates require confirmation.

Checklist:
- [ ] Add extraction prompt
- [ ] Call OpenAI structured output
- [ ] Validate payload
- [ ] Persist candidates and sources

Tests:
- Invalid JSON rejection
- Evidence validation
- Confidence clamping

Dependencies: Message persistence

Security notes: Send only authorized message content to OpenAI.

## 8. Deduplication

Goal: Merge duplicate candidates from repeated or related messages.

Acceptance criteria:
- Match by message ID.
- Match by normalized title/date.
- Match fuzzy title with time proximity.
- Mark duplicate candidates.

Checklist:
- [ ] Normalize title/date
- [ ] Implement fuzzy matching
- [ ] Merge strongest candidate
- [ ] Audit merges

Tests:
- Message ID match
- Normalized match
- Fuzzy match
- Strongest candidate wins

Dependencies: Event extraction

Security notes: Preserve source links for auditability.

## 9. WhatsApp integration

Goal: Send digest and receive confirmation commands via WhatsApp Business Cloud API.

Acceptance criteria:
- Outbound digest can be rendered and sent.
- Inbound webhook parses messages.
- Sender maps to known household actor.

Checklist:
- [ ] Verify webhook
- [ ] Send text digest
- [ ] Parse inbound messages
- [ ] Audit inbound commands

Tests:
- E.164 validation
- Webhook parser tests

Dependencies: Command parser, daily digest generation

Security notes: Verify webhook tokens and avoid leaking message text in logs.

## 10. Command parser

Goal: Support the MVP WhatsApp command grammar.

Acceptance criteria:
- All specified commands parse.
- Output includes intent, indexes, patch, actor, raw text.
- Malformed commands return unknown.

Checklist:
- [ ] Approval commands
- [ ] Rejection commands
- [ ] Edit commands
- [ ] Details/source commands
- [ ] Assignment commands

Tests:
- Command parsing coverage

Dependencies: None

Security notes: Never execute commands without resolving actor authorization.

## 11. Approval workflow

Goal: Convert approved candidates into calendar insertion requests exactly once.

Acceptance criteria:
- Approval is idempotent.
- Rejected/duplicate candidates cannot be approved.
- Calendar insertion requires approval.

Checklist:
- [ ] Resolve digest indexes
- [ ] Apply edits
- [ ] Approve/reject candidates
- [ ] Insert approved events
- [ ] Store calendar event ID

Tests:
- Approval idempotency
- Duplicate insert prevention

Dependencies: Command parser, Calendar integration

Security notes: Actor must belong to the candidate household.

## 12. Scheduler

Goal: Run the daily digest flow at 7:00 AM America/Chicago.

Acceptance criteria:
- Job runs source sync, extraction, dedupe, digest in order.
- Job failures are audited.
- Job is timezone-aware.

Checklist:
- [ ] Add scheduler
- [ ] Add job orchestration
- [ ] Add failure handling

Tests:
- Orchestration order
- Failure path audit

Dependencies: Gmail ingestion, event extraction, dedupe, WhatsApp integration

Security notes: Scheduled jobs must use least-privilege provider tokens.

## 13. Audit logging

Goal: Maintain full audit logs for ingestion, extraction, commands, approvals, and calendar writes.

Acceptance criteria:
- State changes emit audit events.
- Metadata redacts secrets.
- Logs are household-scoped.

Checklist:
- [ ] Add audit helper
- [ ] Wire major workflows
- [ ] Add redaction tests

Tests:
- Redaction
- Audit event shape

Dependencies: Prisma schema

Security notes: Do not store secrets in audit metadata.

## 14. Tests

Goal: Cover MVP safety-critical behavior.

Acceptance criteria:
- Command parser tests exist.
- Extraction validation tests exist.
- Deduplication tests exist.
- Approval idempotency tests exist.

Checklist:
- [ ] Add parser tests
- [ ] Add extraction tests
- [ ] Add dedupe tests
- [ ] Add approval tests

Tests:
- `npm test`
- `node --test tests/*.test.ts`

Dependencies: Core modules

Security notes: Test fixtures must not include real personal messages.

## 15. Docs

Goal: Document setup, safety rules, architecture, and commands.

Acceptance criteria:
- README includes setup.
- `.env.example` exists.
- Commands are documented.
- Socratic Review is included.

Checklist:
- [ ] README setup
- [ ] Environment docs
- [ ] Architecture summary
- [ ] Safety rules

Tests:
- Manual doc review

Dependencies: Backend bootstrap

Security notes: No real secrets in examples.

## 16. Productization TODOs

Goal: Track non-MVP hardening work before production use.

Acceptance criteria:
- Remaining risks are documented.
- Follow-up items are prioritized.
- Expansion to WhatsApp/SMS for both users is tracked.

Checklist:
- [ ] OAuth production hardening
- [ ] Message retention policy
- [ ] Admin UI or operational runbook
- [ ] Multi-user onboarding
- [ ] Observability and alerting

Tests:
- N/A

Dependencies: MVP foundation

Security notes: Include privacy review and retention policy before production.
