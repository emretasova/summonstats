CREATE TYPE "public"."ai_explanation_status" AS ENUM('pending', 'processing', 'generated', 'fallback', 'failed');--> statement-breakpoint
CREATE TABLE "ai_explanation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"public_id" varchar(68) DEFAULT ('aix_' || replace(gen_random_uuid()::text, '-', '')) NOT NULL,
	"report_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"riot_account_id" uuid NOT NULL,
	"status" "ai_explanation_status" DEFAULT 'pending' NOT NULL,
	"visibility" varchar(16) DEFAULT 'private' NOT NULL,
	"locale" "application_locale" NOT NULL,
	"detail" varchar(16) NOT NULL,
	"tone" varchar(16) NOT NULL,
	"source_finding_ids" jsonb NOT NULL,
	"input_hash" varchar(64) NOT NULL,
	"cache_key" varchar(64),
	"prompt_version" varchar(64) NOT NULL,
	"provider_policy_version" varchar(64) NOT NULL,
	"response_schema_version" varchar(64) NOT NULL,
	"payload" jsonb,
	"fallback_reason" varchar(64),
	"safe_error_code" varchar(64),
	"provider_id" varchar(96),
	"model_id" varchar(128),
	"input_tokens" integer,
	"output_tokens" integer,
	"cost_micros" integer,
	"attempt" smallint DEFAULT 0 NOT NULL,
	"max_attempts" smallint DEFAULT 2 NOT NULL,
	"available_at" timestamp with time zone DEFAULT now() NOT NULL,
	"lease_expires_at" timestamp with time zone,
	"lease_token_hash" varchar(64),
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"generated_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_explanation_public_id_check" CHECK ("ai_explanation"."public_id" ~ '^aix_[A-Za-z0-9_-]{8,64}$'),
	CONSTRAINT "ai_explanation_visibility_check" CHECK ("ai_explanation"."visibility" = 'private'),
	CONSTRAINT "ai_explanation_source_findings_check" CHECK (jsonb_typeof("ai_explanation"."source_finding_ids") = 'array' and jsonb_array_length("ai_explanation"."source_finding_ids") between 1 and 8),
	CONSTRAINT "ai_explanation_input_hash_check" CHECK (length("ai_explanation"."input_hash") = 64),
	CONSTRAINT "ai_explanation_cache_key_check" CHECK ("ai_explanation"."cache_key" is null or length("ai_explanation"."cache_key") = 64),
	CONSTRAINT "ai_explanation_detail_check" CHECK ("ai_explanation"."detail" in ('concise', 'standard')),
	CONSTRAINT "ai_explanation_tone_check" CHECK ("ai_explanation"."tone" in ('direct', 'supportive')),
	CONSTRAINT "ai_explanation_attempt_check" CHECK ("ai_explanation"."attempt" between 0 and "ai_explanation"."max_attempts" and "ai_explanation"."max_attempts" between 1 and 3),
	CONSTRAINT "ai_explanation_usage_check" CHECK (("ai_explanation"."input_tokens" is null or "ai_explanation"."input_tokens" >= 0) and ("ai_explanation"."output_tokens" is null or "ai_explanation"."output_tokens" >= 0) and ("ai_explanation"."cost_micros" is null or "ai_explanation"."cost_micros" >= 0)),
	CONSTRAINT "ai_explanation_lease_check" CHECK ((
        "ai_explanation"."status" = 'processing'
        and "ai_explanation"."lease_expires_at" is not null
        and length("ai_explanation"."lease_token_hash") = 64
      ) or (
        "ai_explanation"."status" <> 'processing'
        and "ai_explanation"."lease_expires_at" is null
        and "ai_explanation"."lease_token_hash" is null
      )),
	CONSTRAINT "ai_explanation_lifecycle_check" CHECK ((
        "ai_explanation"."status" in ('pending', 'processing')
        and "ai_explanation"."payload" is null
        and "ai_explanation"."generated_at" is null
        and "ai_explanation"."fallback_reason" is null
        and "ai_explanation"."safe_error_code" is null
      ) or (
        "ai_explanation"."status" = 'generated'
        and "ai_explanation"."payload" is not null
        and "ai_explanation"."generated_at" is not null
        and "ai_explanation"."provider_id" is not null
        and "ai_explanation"."model_id" is not null
        and "ai_explanation"."fallback_reason" is null
        and "ai_explanation"."safe_error_code" is null
      ) or (
        "ai_explanation"."status" = 'fallback'
        and "ai_explanation"."payload" is not null
        and "ai_explanation"."generated_at" is not null
        and "ai_explanation"."fallback_reason" is not null
        and "ai_explanation"."safe_error_code" is null
      ) or (
        "ai_explanation"."status" = 'failed'
        and "ai_explanation"."payload" is null
        and "ai_explanation"."safe_error_code" is not null
      ))
);
--> statement-breakpoint
ALTER TABLE "ai_explanation" ADD CONSTRAINT "ai_explanation_report_id_analysis_report_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."analysis_report"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_explanation" ADD CONSTRAINT "ai_explanation_user_id_application_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."application_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_explanation" ADD CONSTRAINT "ai_explanation_riot_account_id_riot_account_id_fk" FOREIGN KEY ("riot_account_id") REFERENCES "public"."riot_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "ai_explanation_public_id_uidx" ON "ai_explanation" USING btree ("public_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ai_explanation_owner_input_uidx" ON "ai_explanation" USING btree ("user_id","riot_account_id","input_hash","prompt_version","provider_policy_version");--> statement-breakpoint
CREATE INDEX "ai_explanation_owner_idx" ON "ai_explanation" USING btree ("user_id","riot_account_id","requested_at");--> statement-breakpoint
CREATE INDEX "ai_explanation_claim_idx" ON "ai_explanation" USING btree ("status","available_at");