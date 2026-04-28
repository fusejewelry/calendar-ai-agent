# Calendar AI Agent

AI-assisted household calendar agent for Aasim and Peenaz. The MVP scans authorized Gmail messages, extracts likely calendar events, sends a WhatsApp confirmation digest, and inserts only approved events into the shared Google Calendar named `Peenaz/Aasim Calendar`.

This is a standalone product repository. It is intentionally separate from Brain Agent.

## MVP Safety Rules

- No candidate event is inserted without explicit approval.
- All MVP candidates force `requires_confirmation = true`, regardless of model output.
- Invalid JSON, missing source evidence, and unverifiable quotes are rejected.
- Incomplete date/time data clamps confidence below the high-confidence threshold.
- Source tokens are stored only in encrypted byte columns; `.env` is ignored.
- Every state-changing workflow should emit an audit log entry.

## Architecture

- `src/commands`: WhatsApp command grammar.
- `src/extraction`: strict extraction prompt contract and validation.
- `src/dedupe`: message, normalized title/date, and fuzzy time-window matching.
- `src/approvals`: idempotent approval and calendar insertion guards.
- `src/integrations`: Gmail, WhatsApp, and Calendar adapter boundaries.
- `src/jobs`: daily 7:00 AM America/Chicago digest orchestration.
- `prisma`: Postgres schema and initial migration.

## Setup

1. Install Node dependencies:

   ```bash
   npm install
   ```

2. Copy environment values:

   ```bash
   cp .env.example .env
   ```

3. Generate a 32-byte token encryption key:

   ```bash
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
   ```

4. Start Postgres:

   ```bash
   docker compose up -d postgres
   ```

5. Apply migrations:

   ```bash
   npm run prisma:migrate
   npm run prisma:generate
   ```

6. Run tests:

   ```bash
   npm test
   ```

   In this Codex environment, npm is not currently available, so the dependency-free core test suite can be run with:

   ```bash
   node --test tests/*.test.ts
   ```

## Daily Job

The scheduler target is `0 7 * * *` in `America/Chicago`.

The daily job order is:

1. Sync authorized source accounts.
2. Persist raw messages.
3. Extract evidence-backed candidates.
4. Deduplicate candidates.
5. Send WhatsApp digest.

## WhatsApp Commands

Supported grammar:

```text
yes 1
add 1
approve 1
no 1
skip 1
ignore 1
all yes
approve all
edit 1 title <value>
edit 1 date <value>
edit 1 time <value>
edit 1 end <value>
edit 1 location <value>
edit 1 calendar <value>
details 1
source 1
who 1 both
who 1 Aasim
who 1 Peenaz
rescan
help
```

Parser output shape:

```json
{
  "intent": "approve",
  "candidateIds": [],
  "digestIndexes": [1],
  "patch": {},
  "actor": "aasim",
  "rawText": "yes 1"
}
```

## Socratic Review

### Key assumptions

- Gmail is the first authorized source, with WhatsApp and SMS added later through the same `source_accounts` and `raw_messages` abstractions.
- Aasim and Peenaz share a household and a Google Calendar, but source accounts remain user-specific.
- The full previous schema spec was not available in this session, so the schema implements the named tables and constraints from the current prompt.

### Risks identified

- AI extraction can invent missing dates or times, so validation requires quote-backed evidence and clamps incomplete events.
- WhatsApp replies can be ambiguous, so commands use digest indexes and should resolve through `approval_threads.digest_index_map`.
- Duplicate approvals could create duplicate calendar events, so approval and calendar insertion are guarded separately.
- Token leaks would be high impact, so token fields are encrypted binary values and audit metadata is redacted.

### Tradeoffs made

- Core safety logic is dependency-free enough to test with Node's built-in test runner while the project still declares the requested Fastify, Prisma, Zod, Vitest, OpenAI, Google, and WhatsApp stack.
- Calendar, Gmail, and WhatsApp integrations are adapter boundaries in this foundation rather than fully credentialed live API clients, because no secrets or authorized accounts are available locally.

### Why this approach

The MVP should optimize for correctness and reversibility. Persist raw messages, extract only evidence-backed candidates, require confirmation, and make each external write idempotent. That is slower than auto-insertion but much safer for a household calendar.
