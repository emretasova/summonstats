CREATE TYPE "public"."analysis_category" AS ENUM('lane_execution', 'resource_efficiency', 'combat_impact', 'map_objective_impact', 'vision_information', 'decision_consistency');--> statement-breakpoint
CREATE TYPE "public"."analysis_report_status" AS ENUM('pending', 'completed', 'suppressed', 'failed');--> statement-breakpoint
CREATE TYPE "public"."analysis_severity" AS ENUM('positive', 'neutral', 'attention');--> statement-breakpoint
CREATE TYPE "public"."improvement_goal_direction" AS ENUM('at_least', 'at_most');--> statement-breakpoint
CREATE TYPE "public"."improvement_goal_status" AS ENUM('active', 'achieved', 'paused', 'archived');--> statement-breakpoint
CREATE TYPE "public"."performance_score_status" AS ENUM('computed', 'suppressed');--> statement-breakpoint
CREATE TYPE "public"."weekly_summary_status" AS ENUM('generated', 'no_data');--> statement-breakpoint
CREATE TABLE "analysis_report" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"public_id" varchar(68) DEFAULT ('rpt_' || replace(gen_random_uuid()::text, '-', '')) NOT NULL,
	"user_id" uuid NOT NULL,
	"riot_account_id" uuid NOT NULL,
	"status" "analysis_report_status" DEFAULT 'pending' NOT NULL,
	"visibility" varchar(16) DEFAULT 'private' NOT NULL,
	"window_matches" smallint NOT NULL,
	"source_window_hash" varchar(64) NOT NULL,
	"source_watermark" varchar(128) NOT NULL,
	"analysis_version" varchar(64) NOT NULL,
	"safe_error_code" varchar(64),
	"generated_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "analysis_report_public_id_check" CHECK ("analysis_report"."public_id" ~ '^rpt_[A-Za-z0-9_-]{8,64}$'),
	CONSTRAINT "analysis_report_source_window_hash_check" CHECK (length("analysis_report"."source_window_hash") = 64),
	CONSTRAINT "analysis_report_visibility_check" CHECK ("analysis_report"."visibility" = 'private'),
	CONSTRAINT "analysis_report_window_check" CHECK ("analysis_report"."window_matches" in (10, 20, 50))
);
--> statement-breakpoint
CREATE TABLE "benchmark_snapshot" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"metric_key" varchar(64) NOT NULL,
	"cohort_key_hash" varchar(64) NOT NULL,
	"cohort" jsonb NOT NULL,
	"distribution" jsonb NOT NULL,
	"sample_size" integer NOT NULL,
	"effective_sample_size" integer NOT NULL,
	"benchmark_version" varchar(64) NOT NULL,
	"methodology_version" varchar(64) NOT NULL,
	"source_watermark" varchar(128) NOT NULL,
	"generated_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "benchmark_snapshot_cohort_key_hash_check" CHECK (length("benchmark_snapshot"."cohort_key_hash") = 64),
	CONSTRAINT "benchmark_snapshot_sample_check" CHECK ("benchmark_snapshot"."sample_size" >= 500),
	CONSTRAINT "benchmark_snapshot_effective_sample_check" CHECK ("benchmark_snapshot"."effective_sample_size" >= 500 and "benchmark_snapshot"."effective_sample_size" <= "benchmark_snapshot"."sample_size")
);
--> statement-breakpoint
CREATE TABLE "improvement_goal" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"public_id" varchar(68) DEFAULT ('gol_' || replace(gen_random_uuid()::text, '-', '')) NOT NULL,
	"user_id" uuid NOT NULL,
	"riot_account_id" uuid NOT NULL,
	"category" "analysis_category" NOT NULL,
	"direction" "improvement_goal_direction" NOT NULL,
	"target_basis_points" integer NOT NULL,
	"window_matches" smallint NOT NULL,
	"minimum_snapshots" smallint NOT NULL,
	"status" "improvement_goal_status" DEFAULT 'active' NOT NULL,
	"source_finding_ids" jsonb NOT NULL,
	"current_value_basis_points" integer,
	"achieved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "improvement_goal_public_id_check" CHECK ("improvement_goal"."public_id" ~ '^gol_[A-Za-z0-9_-]{8,64}$'),
	CONSTRAINT "improvement_goal_target_check" CHECK ("improvement_goal"."target_basis_points" between 0 and 10000),
	CONSTRAINT "improvement_goal_window_check" CHECK ("improvement_goal"."window_matches" in (10, 20, 50)),
	CONSTRAINT "improvement_goal_minimum_check" CHECK ("improvement_goal"."minimum_snapshots" between 2 and "improvement_goal"."window_matches")
);
--> statement-breakpoint
CREATE TABLE "performance_score_snapshot" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"public_id" varchar(68) DEFAULT ('psc_' || replace(gen_random_uuid()::text, '-', '')) NOT NULL,
	"report_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"riot_account_id" uuid NOT NULL,
	"status" "performance_score_status" NOT NULL,
	"visibility" varchar(16) DEFAULT 'private' NOT NULL,
	"score_basis_points" integer,
	"confidence_basis_points" integer,
	"available_weight_basis_points" integer,
	"category_scores" jsonb,
	"limitations" jsonb NOT NULL,
	"suppression_reason" varchar(64),
	"source_window_matches" smallint NOT NULL,
	"methodology_version" varchar(64) NOT NULL,
	"generated_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "performance_score_public_id_check" CHECK ("performance_score_snapshot"."public_id" ~ '^psc_[A-Za-z0-9_-]{8,64}$'),
	CONSTRAINT "performance_score_visibility_check" CHECK ("performance_score_snapshot"."visibility" = 'private'),
	CONSTRAINT "performance_score_window_check" CHECK ("performance_score_snapshot"."source_window_matches" in (10, 20, 50)),
	CONSTRAINT "performance_score_value_check" CHECK ("performance_score_snapshot"."score_basis_points" is null or "performance_score_snapshot"."score_basis_points" between 0 and 10000),
	CONSTRAINT "performance_score_confidence_check" CHECK ("performance_score_snapshot"."confidence_basis_points" is null or "performance_score_snapshot"."confidence_basis_points" between 0 and 10000),
	CONSTRAINT "performance_score_lifecycle_check" CHECK ((
        "performance_score_snapshot"."status" = 'computed'
        and "performance_score_snapshot"."score_basis_points" is not null
        and "performance_score_snapshot"."confidence_basis_points" is not null
        and "performance_score_snapshot"."available_weight_basis_points" is not null
        and "performance_score_snapshot"."category_scores" is not null
        and "performance_score_snapshot"."suppression_reason" is null
      ) or (
        "performance_score_snapshot"."status" = 'suppressed'
        and "performance_score_snapshot"."score_basis_points" is null
        and "performance_score_snapshot"."suppression_reason" is not null
      ))
);
--> statement-breakpoint
CREATE TABLE "structured_finding" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"public_id" varchar(68) DEFAULT ('fnd_' || replace(gen_random_uuid()::text, '-', '')) NOT NULL,
	"report_id" uuid NOT NULL,
	"match_id" varchar(68) NOT NULL,
	"rule_id" varchar(96) NOT NULL,
	"rule_version" varchar(64) NOT NULL,
	"category" "analysis_category" NOT NULL,
	"severity" "analysis_severity" NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL,
	"evidence" jsonb NOT NULL,
	"comparison_cohort" jsonb,
	"sample_size" integer,
	"percentile_basis_points" integer,
	"confidence_basis_points" integer NOT NULL,
	"repeat_count" smallint DEFAULT 1 NOT NULL,
	"suggested_action_key" varchar(96),
	"limitations" jsonb NOT NULL,
	"benchmark_version" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "structured_finding_public_id_check" CHECK ("structured_finding"."public_id" ~ '^fnd_[A-Za-z0-9_-]{8,64}$'),
	CONSTRAINT "structured_finding_match_id_check" CHECK ("structured_finding"."match_id" ~ '^mat_[A-Za-z0-9_-]{8,64}$'),
	CONSTRAINT "structured_finding_confidence_check" CHECK ("structured_finding"."confidence_basis_points" between 0 and 10000),
	CONSTRAINT "structured_finding_percentile_check" CHECK ("structured_finding"."percentile_basis_points" is null or "structured_finding"."percentile_basis_points" between 0 and 10000),
	CONSTRAINT "structured_finding_repeat_check" CHECK ("structured_finding"."repeat_count" > 0)
);
--> statement-breakpoint
CREATE TABLE "weekly_summary" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"public_id" varchar(68) DEFAULT ('wsm_' || replace(gen_random_uuid()::text, '-', '')) NOT NULL,
	"user_id" uuid NOT NULL,
	"riot_account_id" uuid NOT NULL,
	"status" "weekly_summary_status" NOT NULL,
	"period_start" timestamp with time zone NOT NULL,
	"period_end" timestamp with time zone NOT NULL,
	"payload" jsonb NOT NULL,
	"methodology_version" varchar(64) NOT NULL,
	"generated_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "weekly_summary_public_id_check" CHECK ("weekly_summary"."public_id" ~ '^wsm_[A-Za-z0-9_-]{8,64}$'),
	CONSTRAINT "weekly_summary_period_check" CHECK ("weekly_summary"."period_end" > "weekly_summary"."period_start" and "weekly_summary"."period_end" <= "weekly_summary"."period_start" + interval '8 days')
);
--> statement-breakpoint
ALTER TABLE "analysis_report" ADD CONSTRAINT "analysis_report_user_id_application_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."application_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analysis_report" ADD CONSTRAINT "analysis_report_riot_account_id_riot_account_id_fk" FOREIGN KEY ("riot_account_id") REFERENCES "public"."riot_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "improvement_goal" ADD CONSTRAINT "improvement_goal_user_id_application_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."application_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "improvement_goal" ADD CONSTRAINT "improvement_goal_riot_account_id_riot_account_id_fk" FOREIGN KEY ("riot_account_id") REFERENCES "public"."riot_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "performance_score_snapshot" ADD CONSTRAINT "performance_score_snapshot_report_id_analysis_report_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."analysis_report"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "performance_score_snapshot" ADD CONSTRAINT "performance_score_snapshot_user_id_application_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."application_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "performance_score_snapshot" ADD CONSTRAINT "performance_score_snapshot_riot_account_id_riot_account_id_fk" FOREIGN KEY ("riot_account_id") REFERENCES "public"."riot_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "structured_finding" ADD CONSTRAINT "structured_finding_report_id_analysis_report_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."analysis_report"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weekly_summary" ADD CONSTRAINT "weekly_summary_user_id_application_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."application_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weekly_summary" ADD CONSTRAINT "weekly_summary_riot_account_id_riot_account_id_fk" FOREIGN KEY ("riot_account_id") REFERENCES "public"."riot_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "analysis_report_public_id_uidx" ON "analysis_report" USING btree ("public_id");--> statement-breakpoint
CREATE UNIQUE INDEX "analysis_report_window_version_uidx" ON "analysis_report" USING btree ("user_id","riot_account_id","source_window_hash","analysis_version");--> statement-breakpoint
CREATE INDEX "analysis_report_owner_idx" ON "analysis_report" USING btree ("user_id","riot_account_id","generated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "benchmark_snapshot_version_uidx" ON "benchmark_snapshot" USING btree ("metric_key","cohort_key_hash","benchmark_version");--> statement-breakpoint
CREATE INDEX "benchmark_snapshot_lookup_idx" ON "benchmark_snapshot" USING btree ("metric_key","generated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "improvement_goal_public_id_uidx" ON "improvement_goal" USING btree ("public_id");--> statement-breakpoint
CREATE INDEX "improvement_goal_owner_status_idx" ON "improvement_goal" USING btree ("user_id","riot_account_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "performance_score_public_id_uidx" ON "performance_score_snapshot" USING btree ("public_id");--> statement-breakpoint
CREATE UNIQUE INDEX "performance_score_report_uidx" ON "performance_score_snapshot" USING btree ("report_id");--> statement-breakpoint
CREATE INDEX "performance_score_owner_idx" ON "performance_score_snapshot" USING btree ("user_id","riot_account_id","generated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "structured_finding_public_id_uidx" ON "structured_finding" USING btree ("public_id");--> statement-breakpoint
CREATE UNIQUE INDEX "structured_finding_report_rule_match_uidx" ON "structured_finding" USING btree ("report_id","rule_id","rule_version","match_id","severity");--> statement-breakpoint
CREATE INDEX "structured_finding_report_idx" ON "structured_finding" USING btree ("report_id","occurred_at");--> statement-breakpoint
CREATE UNIQUE INDEX "weekly_summary_public_id_uidx" ON "weekly_summary" USING btree ("public_id");--> statement-breakpoint
CREATE UNIQUE INDEX "weekly_summary_owner_period_uidx" ON "weekly_summary" USING btree ("user_id","riot_account_id","period_start","methodology_version");--> statement-breakpoint
CREATE INDEX "weekly_summary_owner_idx" ON "weekly_summary" USING btree ("user_id","riot_account_id","period_end");