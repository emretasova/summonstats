CREATE TYPE "public"."account_lifecycle_state" AS ENUM('active', 'suppressed', 'deleted');--> statement-breakpoint
CREATE TYPE "public"."deletion_status" AS ENUM('requested', 'suppressed', 'purging', 'rebuilding', 'completed', 'failed');--> statement-breakpoint
CREATE TYPE "public"."job_queue" AS ENUM('interactive', 'discovery', 'ingestion', 'normalization', 'analytics', 'maintenance');--> statement-breakpoint
CREATE TYPE "public"."job_run_status" AS ENUM('queued', 'running', 'succeeded', 'failed', 'dead_lettered', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."official_rank_tier" AS ENUM('IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER', 'GRANDMASTER', 'CHALLENGER');--> statement-breakpoint
CREATE TYPE "public"."projection_rebuild_status" AS ENUM('current', 'pending', 'rebuilding', 'failed');--> statement-breakpoint
CREATE TYPE "public"."regional_cluster" AS ENUM('AMERICAS', 'EUROPE', 'ASIA', 'SEA');--> statement-breakpoint
CREATE TYPE "public"."riot_platform" AS ENUM('BR1', 'EUN1', 'EUW1', 'JP1', 'KR', 'LA1', 'LA2', 'NA1', 'OC1', 'TR1', 'RU', 'PH2', 'SG2', 'TH2', 'TW2', 'VN2');--> statement-breakpoint
CREATE TYPE "public"."source_parser_status" AS ENUM('captured', 'validated', 'normalized', 'quarantined', 'expired');--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_type" varchar(32) NOT NULL,
	"actor_ref" varchar(128),
	"action" varchar(96) NOT NULL,
	"target_type" varchar(64) NOT NULL,
	"target_ref" varchar(128),
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dead_letter" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_run_id" uuid NOT NULL,
	"terminal_category" varchar(64) NOT NULL,
	"attempts" smallint NOT NULL,
	"payload_object_key" text,
	"safe_error_code" varchar(64) NOT NULL,
	"error_fingerprint" varchar(64) NOT NULL,
	"resolved" boolean DEFAULT false NOT NULL,
	"resolved_at" timestamp with time zone,
	"replay_job_run_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "dead_letter_attempts_check" CHECK ("dead_letter"."attempts" > 0),
	CONSTRAINT "dead_letter_error_fingerprint_check" CHECK (length("dead_letter"."error_fingerprint") = 64)
);
--> statement-breakpoint
CREATE TABLE "deletion_request" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_source" varchar(32) NOT NULL,
	"subject_lookup_hash" varchar(64) NOT NULL,
	"verification_reference" varchar(128),
	"status" "deletion_status" DEFAULT 'requested' NOT NULL,
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	"safe_error_code" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "deletion_request_subject_lookup_hash_check" CHECK (length("deletion_request"."subject_lookup_hash") = 64)
);
--> statement-breakpoint
CREATE TABLE "job_run" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"queue" "job_queue" NOT NULL,
	"job_type" varchar(96) NOT NULL,
	"idempotency_key" varchar(64) NOT NULL,
	"trigger" varchar(32) NOT NULL,
	"priority" smallint NOT NULL,
	"subject_ref" varchar(128),
	"source_window_start" timestamp with time zone,
	"source_window_end" timestamp with time zone,
	"method_version" varchar(64) NOT NULL,
	"source_budget_key" varchar(96),
	"attempt" smallint DEFAULT 0 NOT NULL,
	"max_attempts" smallint DEFAULT 5 NOT NULL,
	"status" "job_run_status" DEFAULT 'queued' NOT NULL,
	"safe_error_code" varchar(64),
	"error_fingerprint" varchar(64),
	"queued_at" timestamp with time zone DEFAULT now() NOT NULL,
	"started_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "job_run_idempotency_key_check" CHECK (length("job_run"."idempotency_key") = 64),
	CONSTRAINT "job_run_priority_check" CHECK ("job_run"."priority" between 1 and 100),
	CONSTRAINT "job_run_attempt_check" CHECK ("job_run"."attempt" >= 0),
	CONSTRAINT "job_run_max_attempts_check" CHECK ("job_run"."max_attempts" > 0),
	CONSTRAINT "job_run_source_window_check" CHECK ("job_run"."source_window_end" is null or "job_run"."source_window_start" is null or "job_run"."source_window_end" >= "job_run"."source_window_start")
);
--> statement-breakpoint
CREATE TABLE "projection_lineage" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"projection_type" varchar(64) NOT NULL,
	"projection_key_hash" varchar(64) NOT NULL,
	"method_version" varchar(64) NOT NULL,
	"input_watermark" varchar(128) NOT NULL,
	"rebuild_status" "projection_rebuild_status" DEFAULT 'current' NOT NULL,
	"generated_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "projection_lineage_projection_key_hash_check" CHECK (length("projection_lineage"."projection_key_hash") = 64)
);
--> statement-breakpoint
CREATE TABLE "rank_snapshot" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"platform_account_id" uuid NOT NULL,
	"source_object_id" uuid,
	"queue_id" smallint DEFAULT 420 NOT NULL,
	"tier" "official_rank_tier" NOT NULL,
	"division" varchar(3),
	"league_points" integer NOT NULL,
	"wins" integer NOT NULL,
	"losses" integer NOT NULL,
	"observed_at" timestamp with time zone NOT NULL,
	"source_version" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rank_snapshot_queue_check" CHECK ("rank_snapshot"."queue_id" = 420),
	CONSTRAINT "rank_snapshot_lp_check" CHECK ("rank_snapshot"."league_points" >= 0),
	CONSTRAINT "rank_snapshot_wins_check" CHECK ("rank_snapshot"."wins" >= 0),
	CONSTRAINT "rank_snapshot_losses_check" CHECK ("rank_snapshot"."losses" >= 0)
);
--> statement-breakpoint
CREATE TABLE "riot_account" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"public_id" varchar(68) NOT NULL,
	"puuid_ciphertext" text NOT NULL,
	"puuid_lookup_hash" varchar(64) NOT NULL,
	"puuid_key_version" integer NOT NULL,
	"current_game_name" varchar(127) NOT NULL,
	"current_tag_line" varchar(32) NOT NULL,
	"identity_refreshed_at" timestamp with time zone NOT NULL,
	"lifecycle_state" "account_lifecycle_state" DEFAULT 'active' NOT NULL,
	"discovered_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "riot_account_public_id_check" CHECK ("riot_account"."public_id" ~ '^ply_[A-Za-z0-9_-]{8,64}$'),
	CONSTRAINT "riot_account_puuid_lookup_hash_check" CHECK (length("riot_account"."puuid_lookup_hash") = 64),
	CONSTRAINT "riot_account_key_version_check" CHECK ("riot_account"."puuid_key_version" > 0)
);
--> statement-breakpoint
CREATE TABLE "riot_platform_account" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"riot_account_id" uuid NOT NULL,
	"platform" "riot_platform" NOT NULL,
	"summoner_id_ciphertext" text,
	"summoner_id_key_version" integer,
	"profile_icon_id" integer,
	"summoner_level" integer,
	"last_resolved_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "riot_platform_account_summoner_level_check" CHECK ("riot_platform_account"."summoner_level" is null or "riot_platform_account"."summoner_level" >= 0),
	CONSTRAINT "riot_platform_account_key_version_check" CHECK ("riot_platform_account"."summoner_id_key_version" is null or "riot_platform_account"."summoner_id_key_version" > 0)
);
--> statement-breakpoint
CREATE TABLE "source_object" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"endpoint_family" varchar(64) NOT NULL,
	"route" varchar(32) NOT NULL,
	"regional_cluster" "regional_cluster",
	"object_key" text NOT NULL,
	"checksum_sha256" varchar(64) NOT NULL,
	"captured_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"parser_status" "source_parser_status" DEFAULT 'captured' NOT NULL,
	"parser_version" varchar(64),
	"schema_hash" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "source_object_checksum_sha256_check" CHECK (length("source_object"."checksum_sha256") = 64),
	CONSTRAINT "source_object_expiry_check" CHECK ("source_object"."expires_at" > "source_object"."captured_at")
);
--> statement-breakpoint
CREATE TABLE "suppression_tombstone" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subject_token_hash" varchar(64) NOT NULL,
	"reason_class" varchar(32) NOT NULL,
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "suppression_tombstone_subject_token_hash_check" CHECK (length("suppression_tombstone"."subject_token_hash") = 64)
);
--> statement-breakpoint
ALTER TABLE "dead_letter" ADD CONSTRAINT "dead_letter_job_run_id_job_run_id_fk" FOREIGN KEY ("job_run_id") REFERENCES "public"."job_run"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dead_letter" ADD CONSTRAINT "dead_letter_replay_job_run_id_job_run_id_fk" FOREIGN KEY ("replay_job_run_id") REFERENCES "public"."job_run"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rank_snapshot" ADD CONSTRAINT "rank_snapshot_platform_account_id_riot_platform_account_id_fk" FOREIGN KEY ("platform_account_id") REFERENCES "public"."riot_platform_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rank_snapshot" ADD CONSTRAINT "rank_snapshot_source_object_id_source_object_id_fk" FOREIGN KEY ("source_object_id") REFERENCES "public"."source_object"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "riot_platform_account" ADD CONSTRAINT "riot_platform_account_riot_account_id_riot_account_id_fk" FOREIGN KEY ("riot_account_id") REFERENCES "public"."riot_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_log_target_idx" ON "audit_log" USING btree ("target_type","target_ref","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "dead_letter_job_run_uidx" ON "dead_letter" USING btree ("job_run_id");--> statement-breakpoint
CREATE INDEX "dead_letter_unresolved_idx" ON "dead_letter" USING btree ("resolved","created_at");--> statement-breakpoint
CREATE INDEX "deletion_request_subject_idx" ON "deletion_request" USING btree ("subject_lookup_hash","status");--> statement-breakpoint
CREATE UNIQUE INDEX "job_run_idempotency_key_uidx" ON "job_run" USING btree ("idempotency_key");--> statement-breakpoint
CREATE INDEX "job_run_queue_status_idx" ON "job_run" USING btree ("queue","status","queued_at");--> statement-breakpoint
CREATE INDEX "job_run_subject_idx" ON "job_run" USING btree ("subject_ref","job_type");--> statement-breakpoint
CREATE UNIQUE INDEX "projection_lineage_version_uidx" ON "projection_lineage" USING btree ("projection_type","projection_key_hash","method_version");--> statement-breakpoint
CREATE INDEX "projection_lineage_rebuild_idx" ON "projection_lineage" USING btree ("rebuild_status","updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "rank_snapshot_observation_uidx" ON "rank_snapshot" USING btree ("platform_account_id","queue_id","observed_at");--> statement-breakpoint
CREATE INDEX "rank_snapshot_current_idx" ON "rank_snapshot" USING btree ("platform_account_id","queue_id","observed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "riot_account_public_id_uidx" ON "riot_account" USING btree ("public_id");--> statement-breakpoint
CREATE UNIQUE INDEX "riot_account_puuid_lookup_hash_uidx" ON "riot_account" USING btree ("puuid_lookup_hash");--> statement-breakpoint
CREATE INDEX "riot_account_current_riot_id_idx" ON "riot_account" USING btree ("current_game_name","current_tag_line");--> statement-breakpoint
CREATE INDEX "riot_account_lifecycle_idx" ON "riot_account" USING btree ("lifecycle_state");--> statement-breakpoint
CREATE UNIQUE INDEX "riot_platform_account_membership_uidx" ON "riot_platform_account" USING btree ("riot_account_id","platform");--> statement-breakpoint
CREATE INDEX "riot_platform_account_platform_idx" ON "riot_platform_account" USING btree ("platform","last_resolved_at");--> statement-breakpoint
CREATE UNIQUE INDEX "source_object_object_key_uidx" ON "source_object" USING btree ("object_key");--> statement-breakpoint
CREATE INDEX "source_object_expiry_idx" ON "source_object" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "source_object_parser_status_idx" ON "source_object" USING btree ("parser_status","captured_at");--> statement-breakpoint
CREATE UNIQUE INDEX "suppression_tombstone_subject_uidx" ON "suppression_tombstone" USING btree ("subject_token_hash");--> statement-breakpoint
CREATE INDEX "suppression_tombstone_expiry_idx" ON "suppression_tombstone" USING btree ("expires_at");