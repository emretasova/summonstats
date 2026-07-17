CREATE TYPE "public"."application_locale" AS ENUM('en', 'tr');--> statement-breakpoint
CREATE TYPE "public"."application_role" AS ENUM('admin', 'analyst', 'support');--> statement-breakpoint
CREATE TYPE "public"."application_user_lifecycle_state" AS ENUM('active', 'deletion_requested', 'deleted');--> statement-breakpoint
CREATE TYPE "public"."matchup_role" AS ENUM('TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY');--> statement-breakpoint
CREATE TYPE "public"."ownership_evidence_type" AS ENUM('none', 'rso');--> statement-breakpoint
CREATE TYPE "public"."privacy_request_status" AS ENUM('requested', 'processing', 'completed', 'failed', 'expired');--> statement-breakpoint
CREATE TYPE "public"."privacy_request_type" AS ENUM('export', 'delete');--> statement-breakpoint
CREATE TYPE "public"."riot_account_relationship" AS ENUM('saved', 'followed', 'owned');--> statement-breakpoint
CREATE TABLE "account_privacy_request" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"public_id" varchar(68) DEFAULT ('prq_' || replace(gen_random_uuid()::text, '-', '')) NOT NULL,
	"user_id" uuid NOT NULL,
	"request_type" "privacy_request_type" NOT NULL,
	"status" "privacy_request_status" DEFAULT 'requested' NOT NULL,
	"idempotency_key" varchar(64) NOT NULL,
	"export_object_key" text,
	"export_expires_at" timestamp with time zone,
	"safe_error_code" varchar(64),
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "account_privacy_request_public_id_check" CHECK ("account_privacy_request"."public_id" ~ '^prq_[A-Za-z0-9_-]{8,64}$'),
	CONSTRAINT "account_privacy_request_idempotency_key_check" CHECK (length("account_privacy_request"."idempotency_key") = 64)
);
--> statement-breakpoint
CREATE TABLE "application_device" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"public_id" varchar(68) DEFAULT ('dev_' || replace(gen_random_uuid()::text, '-', '')) NOT NULL,
	"user_id" uuid NOT NULL,
	"display_name" varchar(120) NOT NULL,
	"public_key_hash" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "application_device_public_id_check" CHECK ("application_device"."public_id" ~ '^dev_[A-Za-z0-9_-]{8,64}$'),
	CONSTRAINT "application_device_public_key_hash_check" CHECK (length("application_device"."public_key_hash") = 64)
);
--> statement-breakpoint
CREATE TABLE "application_user" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"public_id" varchar(68) DEFAULT ('usr_' || replace(gen_random_uuid()::text, '-', '')) NOT NULL,
	"name" varchar(160),
	"email" varchar(320) NOT NULL,
	"email_verified" timestamp with time zone,
	"image" text,
	"locale" "application_locale" DEFAULT 'en' NOT NULL,
	"timezone" varchar(64) DEFAULT 'UTC' NOT NULL,
	"lifecycle_state" "application_user_lifecycle_state" DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "application_user_public_id_check" CHECK ("application_user"."public_id" ~ '^usr_[A-Za-z0-9_-]{8,64}$'),
	CONSTRAINT "application_user_email_normalized_check" CHECK ("application_user"."email" = lower("application_user"."email"))
);
--> statement-breakpoint
CREATE TABLE "auth_identity" (
	"user_id" uuid NOT NULL,
	"type" varchar(32) NOT NULL,
	"provider" varchar(64) NOT NULL,
	"provider_account_id" varchar(255) NOT NULL,
	"refresh_token_ciphertext" text,
	"access_token_ciphertext" text,
	"expires_at" integer,
	"token_type" varchar(32),
	"scope" text,
	"id_token_ciphertext" text,
	"session_state" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "auth_identity_provider_subject_pk" PRIMARY KEY("provider","provider_account_id"),
	CONSTRAINT "auth_identity_oauth_provider_disabled_check" CHECK ("auth_identity"."provider" = '__oauth_provider_disabled__')
);
--> statement-breakpoint
CREATE TABLE "auth_session" (
	"session_token" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"expires" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auth_verification_token" (
	"identifier" varchar(320) NOT NULL,
	"token" text NOT NULL,
	"expires" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "auth_verification_token_identifier_token_pk" PRIMARY KEY("identifier","token"),
	CONSTRAINT "auth_verification_token_identifier_normalized_check" CHECK ("auth_verification_token"."identifier" = lower("auth_verification_token"."identifier"))
);
--> statement-breakpoint
CREATE TABLE "role_grant" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"role" "application_role" NOT NULL,
	"granted_by_actor_ref" varchar(128) NOT NULL,
	"granted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "saved_matchup" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"champion_id" integer NOT NULL,
	"opponent_champion_id" integer NOT NULL,
	"role" "matchup_role" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "saved_matchup_champion_check" CHECK ("saved_matchup"."champion_id" > 0),
	CONSTRAINT "saved_matchup_opponent_check" CHECK ("saved_matchup"."opponent_champion_id" > 0),
	CONSTRAINT "saved_matchup_distinct_champions_check" CHECK ("saved_matchup"."champion_id" <> "saved_matchup"."opponent_champion_id")
);
--> statement-breakpoint
CREATE TABLE "user_preference" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"locale" "application_locale" DEFAULT 'en' NOT NULL,
	"timezone" varchar(64) DEFAULT 'UTC' NOT NULL,
	"analytics_consent" boolean DEFAULT false NOT NULL,
	"product_email_consent" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_riot_account_link" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"riot_account_id" uuid NOT NULL,
	"relationship" "riot_account_relationship" NOT NULL,
	"evidence_type" "ownership_evidence_type" DEFAULT 'none' NOT NULL,
	"evidence_reference" varchar(128),
	"verified_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_riot_account_link_ownership_evidence_check" CHECK ((
        ("user_riot_account_link"."relationship" = 'owned' and "user_riot_account_link"."evidence_type" = 'rso' and "user_riot_account_link"."verified_at" is not null)
        or
        ("user_riot_account_link"."relationship" <> 'owned' and "user_riot_account_link"."evidence_type" = 'none' and "user_riot_account_link"."verified_at" is null)
      ))
);
--> statement-breakpoint
ALTER TABLE "account_privacy_request" ADD CONSTRAINT "account_privacy_request_user_id_application_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."application_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "application_device" ADD CONSTRAINT "application_device_user_id_application_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."application_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth_identity" ADD CONSTRAINT "auth_identity_user_id_application_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."application_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth_session" ADD CONSTRAINT "auth_session_user_id_application_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."application_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "role_grant" ADD CONSTRAINT "role_grant_user_id_application_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."application_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_matchup" ADD CONSTRAINT "saved_matchup_user_id_application_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."application_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_preference" ADD CONSTRAINT "user_preference_user_id_application_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."application_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_riot_account_link" ADD CONSTRAINT "user_riot_account_link_user_id_application_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."application_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_riot_account_link" ADD CONSTRAINT "user_riot_account_link_riot_account_id_riot_account_id_fk" FOREIGN KEY ("riot_account_id") REFERENCES "public"."riot_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "account_privacy_request_public_id_uidx" ON "account_privacy_request" USING btree ("public_id");--> statement-breakpoint
CREATE UNIQUE INDEX "account_privacy_request_idempotency_uidx" ON "account_privacy_request" USING btree ("idempotency_key");--> statement-breakpoint
CREATE INDEX "account_privacy_request_user_status_idx" ON "account_privacy_request" USING btree ("user_id","status","requested_at");--> statement-breakpoint
CREATE UNIQUE INDEX "application_device_public_id_uidx" ON "application_device" USING btree ("public_id");--> statement-breakpoint
CREATE UNIQUE INDEX "application_device_user_key_uidx" ON "application_device" USING btree ("user_id","public_key_hash");--> statement-breakpoint
CREATE INDEX "application_device_user_idx" ON "application_device" USING btree ("user_id","revoked_at");--> statement-breakpoint
CREATE UNIQUE INDEX "application_user_public_id_uidx" ON "application_user" USING btree ("public_id");--> statement-breakpoint
CREATE UNIQUE INDEX "application_user_email_uidx" ON "application_user" USING btree ("email");--> statement-breakpoint
CREATE INDEX "application_user_lifecycle_idx" ON "application_user" USING btree ("lifecycle_state","updated_at");--> statement-breakpoint
CREATE INDEX "auth_identity_user_idx" ON "auth_identity" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "auth_session_user_idx" ON "auth_session" USING btree ("user_id","expires");--> statement-breakpoint
CREATE INDEX "auth_session_expiry_idx" ON "auth_session" USING btree ("expires");--> statement-breakpoint
CREATE INDEX "auth_verification_token_expiry_idx" ON "auth_verification_token" USING btree ("expires");--> statement-breakpoint
CREATE UNIQUE INDEX "role_grant_user_role_uidx" ON "role_grant" USING btree ("user_id","role");--> statement-breakpoint
CREATE INDEX "role_grant_active_idx" ON "role_grant" USING btree ("user_id","revoked_at");--> statement-breakpoint
CREATE UNIQUE INDEX "saved_matchup_user_cohort_uidx" ON "saved_matchup" USING btree ("user_id","champion_id","opponent_champion_id","role");--> statement-breakpoint
CREATE INDEX "saved_matchup_user_idx" ON "saved_matchup" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "user_riot_account_link_membership_uidx" ON "user_riot_account_link" USING btree ("user_id","riot_account_id");--> statement-breakpoint
CREATE INDEX "user_riot_account_link_user_idx" ON "user_riot_account_link" USING btree ("user_id","relationship");