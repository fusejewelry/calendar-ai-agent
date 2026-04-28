CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE "HouseholdRole" AS ENUM ('admin', 'member');
CREATE TYPE "SourceProvider" AS ENUM ('gmail', 'whatsapp', 'sms');
CREATE TYPE "RawMessageStatus" AS ENUM ('pending', 'extracted', 'failed', 'ignored');
CREATE TYPE "CandidateStatus" AS ENUM ('pending', 'approved', 'rejected', 'inserted', 'duplicate');
CREATE TYPE "ApprovalThreadStatus" AS ENUM ('open', 'completed', 'expired');
CREATE TYPE "AuditAction" AS ENUM ('source_synced', 'message_stored', 'extraction_requested', 'extraction_rejected', 'candidate_created', 'candidate_merged', 'digest_sent', 'command_received', 'candidate_approved', 'candidate_rejected', 'candidate_edited', 'calendar_inserted', 'calendar_insert_failed');

CREATE TABLE "users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "display_name" text NOT NULL,
  "normalized_name" text NOT NULL,
  "email" text UNIQUE,
  "phone_e164" text UNIQUE,
  "timezone" text NOT NULL DEFAULT 'America/Chicago',
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE "households" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "name" text NOT NULL,
  "timezone" text NOT NULL DEFAULT 'America/Chicago',
  "shared_calendar_id" text,
  "shared_calendar_name" text NOT NULL DEFAULT 'Peenaz/Aasim Calendar',
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE "household_members" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "household_id" uuid NOT NULL REFERENCES "households"("id") ON DELETE CASCADE,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "role" "HouseholdRole" NOT NULL DEFAULT 'member',
  "created_at" timestamptz NOT NULL DEFAULT now(),
  UNIQUE ("household_id", "user_id")
);

CREATE TABLE "source_accounts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "household_id" uuid NOT NULL REFERENCES "households"("id") ON DELETE CASCADE,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "provider" "SourceProvider" NOT NULL,
  "external_account_id" text NOT NULL,
  "email" text,
  "phone_e164" text,
  "encrypted_access_token" bytea,
  "encrypted_refresh_token" bytea,
  "token_expires_at" timestamptz,
  "scopes" text[] NOT NULL DEFAULT ARRAY[]::text[],
  "sync_cursor" text,
  "last_synced_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  UNIQUE ("provider", "external_account_id")
);

CREATE TABLE "raw_messages" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "household_id" uuid NOT NULL REFERENCES "households"("id") ON DELETE CASCADE,
  "source_account_id" uuid NOT NULL REFERENCES "source_accounts"("id") ON DELETE CASCADE,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "provider" "SourceProvider" NOT NULL,
  "provider_message_id" text NOT NULL,
  "thread_id" text,
  "sender" text,
  "recipients" text[] NOT NULL DEFAULT ARRAY[]::text[],
  "subject" text,
  "snippet" text,
  "body_text" text,
  "received_at" timestamptz NOT NULL,
  "payload_hash" text NOT NULL,
  "status" "RawMessageStatus" NOT NULL DEFAULT 'pending',
  "metadata" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  UNIQUE ("provider", "provider_message_id")
);

CREATE TABLE "event_candidates" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "household_id" uuid NOT NULL REFERENCES "households"("id") ON DELETE CASCADE,
  "owner_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "title" text NOT NULL,
  "description" text,
  "start_at" timestamptz,
  "end_at" timestamptz,
  "timezone" text NOT NULL DEFAULT 'America/Chicago',
  "location" text,
  "attendees" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "calendar_id" text,
  "confidence" numeric(4,3) NOT NULL,
  "requires_confirmation" boolean NOT NULL DEFAULT true,
  "evidence" jsonb NOT NULL,
  "extraction_payload" jsonb NOT NULL,
  "normalized_title" text NOT NULL,
  "normalized_date" text,
  "dedupe_key" text,
  "duplicate_of_candidate_id" uuid REFERENCES "event_candidates"("id") ON DELETE SET NULL,
  "status" "CandidateStatus" NOT NULL DEFAULT 'pending',
  "approved_by_user_id" uuid,
  "approved_at" timestamptz,
  "calendar_event_id" text,
  "inserted_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE "candidate_sources" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "candidate_id" uuid NOT NULL REFERENCES "event_candidates"("id") ON DELETE CASCADE,
  "raw_message_id" uuid NOT NULL REFERENCES "raw_messages"("id") ON DELETE CASCADE,
  "evidence_text" text NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  UNIQUE ("candidate_id", "raw_message_id")
);

CREATE TABLE "approval_threads" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "household_id" uuid NOT NULL REFERENCES "households"("id") ON DELETE CASCADE,
  "candidate_id" uuid REFERENCES "event_candidates"("id") ON DELETE CASCADE,
  "channel" "SourceProvider" NOT NULL DEFAULT 'whatsapp',
  "external_thread_id" text,
  "digest_date" timestamptz NOT NULL,
  "digest_index_map" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "status" "ApprovalThreadStatus" NOT NULL DEFAULT 'open',
  "sent_at" timestamptz,
  "completed_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE "audit_log" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "household_id" uuid NOT NULL REFERENCES "households"("id") ON DELETE CASCADE,
  "actor_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "action" "AuditAction" NOT NULL,
  "entity_type" text NOT NULL,
  "entity_id" text,
  "metadata" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX "source_accounts_household_provider_idx" ON "source_accounts" ("household_id", "provider");
CREATE INDEX "raw_messages_household_received_idx" ON "raw_messages" ("household_id", "received_at");
CREATE INDEX "event_candidates_household_status_idx" ON "event_candidates" ("household_id", "status");
CREATE INDEX "event_candidates_dedupe_key_idx" ON "event_candidates" ("dedupe_key");
CREATE INDEX "approval_threads_household_digest_idx" ON "approval_threads" ("household_id", "digest_date");
CREATE INDEX "audit_log_household_created_idx" ON "audit_log" ("household_id", "created_at");
