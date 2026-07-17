CREATE TABLE "champion_mastery_snapshot" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"platform_account_id" uuid NOT NULL,
	"source_object_id" uuid,
	"champion_id" integer NOT NULL,
	"champion_level" smallint NOT NULL,
	"champion_points" integer NOT NULL,
	"last_played_at" timestamp with time zone NOT NULL,
	"observed_at" timestamp with time zone NOT NULL,
	"source_version" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "champion_mastery_values_check" CHECK ("champion_mastery_snapshot"."champion_id" > 0 and "champion_mastery_snapshot"."champion_level" between 0 and 10 and "champion_mastery_snapshot"."champion_points" >= 0)
);
--> statement-breakpoint
CREATE TABLE "champion_role_aggregate" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"champion_id" integer NOT NULL,
	"role" "matchup_role" NOT NULL,
	"platform" "riot_platform",
	"patch_range" varchar(64) NOT NULL,
	"rank_band" varchar(32) NOT NULL,
	"sample_size" integer NOT NULL,
	"wins" integer NOT NULL,
	"metrics" jsonb NOT NULL,
	"methodology_version" varchar(64) NOT NULL,
	"source_watermark" varchar(128) NOT NULL,
	"generated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "champion_role_aggregate_values_check" CHECK ("champion_role_aggregate"."champion_id" > 0 and "champion_role_aggregate"."sample_size" >= 0 and "champion_role_aggregate"."wins" >= 0 and "champion_role_aggregate"."wins" <= "champion_role_aggregate"."sample_size")
);
--> statement-breakpoint
CREATE TABLE "matchup_aggregate" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"champion_id" integer NOT NULL,
	"opponent_champion_id" integer NOT NULL,
	"role" "matchup_role" NOT NULL,
	"platform" "riot_platform",
	"patch_range" varchar(64) NOT NULL,
	"rank_band" varchar(32) NOT NULL,
	"sample_size" integer NOT NULL,
	"wins" integer NOT NULL,
	"build_paths" jsonb NOT NULL,
	"rune_pages" jsonb NOT NULL,
	"methodology_version" varchar(64) NOT NULL,
	"source_watermark" varchar(128) NOT NULL,
	"generated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "matchup_aggregate_values_check" CHECK ("matchup_aggregate"."champion_id" > 0 and "matchup_aggregate"."opponent_champion_id" > 0 and "matchup_aggregate"."champion_id" <> "matchup_aggregate"."opponent_champion_id" and "matchup_aggregate"."sample_size" >= 0 and "matchup_aggregate"."wins" >= 0 and "matchup_aggregate"."wins" <= "matchup_aggregate"."sample_size")
);
--> statement-breakpoint
CREATE TABLE "normalized_item_path" (
	"match_id" uuid NOT NULL,
	"participant_id" smallint NOT NULL,
	"purchases" jsonb NOT NULL,
	"normalization_version" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "normalized_item_path_pk" PRIMARY KEY("match_id","participant_id"),
	CONSTRAINT "normalized_item_path_participant_check" CHECK ("normalized_item_path"."participant_id" between 1 and 10)
);
--> statement-breakpoint
CREATE TABLE "normalized_match_participant" (
	"match_id" uuid NOT NULL,
	"participant_id" smallint NOT NULL,
	"riot_account_id" uuid,
	"subject_lookup_hash" varchar(64) NOT NULL,
	"team_id" smallint NOT NULL,
	"champion_id" integer NOT NULL,
	"role" "matchup_role",
	"win" boolean NOT NULL,
	"kills" smallint NOT NULL,
	"deaths" smallint NOT NULL,
	"assists" smallint NOT NULL,
	"creep_score" integer NOT NULL,
	"gold_earned" integer NOT NULL,
	"vision_score" integer NOT NULL,
	"damage_to_champions" integer NOT NULL,
	"item_ids" jsonb NOT NULL,
	"perk_ids" jsonb NOT NULL,
	"normalization_version" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "normalized_match_participant_pk" PRIMARY KEY("match_id","participant_id"),
	CONSTRAINT "normalized_match_participant_id_check" CHECK ("normalized_match_participant"."participant_id" between 1 and 10),
	CONSTRAINT "normalized_match_participant_subject_hash_check" CHECK (length("normalized_match_participant"."subject_lookup_hash") = 64),
	CONSTRAINT "normalized_match_participant_team_check" CHECK ("normalized_match_participant"."team_id" in (100, 200)),
	CONSTRAINT "normalized_match_participant_values_check" CHECK ("normalized_match_participant"."champion_id" > 0 and "normalized_match_participant"."kills" >= 0 and "normalized_match_participant"."deaths" >= 0 and "normalized_match_participant"."assists" >= 0 and "normalized_match_participant"."creep_score" >= 0 and "normalized_match_participant"."gold_earned" >= 0 and "normalized_match_participant"."vision_score" >= 0 and "normalized_match_participant"."damage_to_champions" >= 0)
);
--> statement-breakpoint
CREATE TABLE "normalized_match" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"public_id" varchar(68) DEFAULT ('mat_' || replace(gen_random_uuid()::text, '-', '')) NOT NULL,
	"source_object_id" uuid NOT NULL,
	"riot_match_id_ciphertext" text NOT NULL,
	"riot_match_id_lookup_hash" varchar(64) NOT NULL,
	"riot_match_id_key_version" integer NOT NULL,
	"platform" "riot_platform" NOT NULL,
	"regional_cluster" "regional_cluster" NOT NULL,
	"queue_id" smallint DEFAULT 420 NOT NULL,
	"game_version" varchar(64) NOT NULL,
	"data_dragon_version" varchar(32),
	"game_started_at" timestamp with time zone NOT NULL,
	"game_ended_at" timestamp with time zone NOT NULL,
	"duration_seconds" integer NOT NULL,
	"normalization_version" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "normalized_match_public_id_check" CHECK ("normalized_match"."public_id" ~ '^mat_[A-Za-z0-9_-]{8,64}$'),
	CONSTRAINT "normalized_match_lookup_hash_check" CHECK (length("normalized_match"."riot_match_id_lookup_hash") = 64),
	CONSTRAINT "normalized_match_key_version_check" CHECK ("normalized_match"."riot_match_id_key_version" > 0),
	CONSTRAINT "normalized_match_queue_check" CHECK ("normalized_match"."queue_id" = 420),
	CONSTRAINT "normalized_match_time_check" CHECK ("normalized_match"."game_ended_at" >= "normalized_match"."game_started_at" and "normalized_match"."duration_seconds" > 0)
);
--> statement-breakpoint
CREATE TABLE "normalized_timeline_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"match_id" uuid NOT NULL,
	"event_index" integer NOT NULL,
	"event_type" varchar(32) NOT NULL,
	"timestamp_ms" integer NOT NULL,
	"actor_participant_id" smallint,
	"target_participant_id" smallint,
	"assistants" jsonb NOT NULL,
	"item_id" integer,
	"before_item_id" integer,
	"after_item_id" integer,
	"team_id" smallint,
	"objective_type" varchar(64),
	"normalization_version" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "normalized_timeline_event_values_check" CHECK ("normalized_timeline_event"."event_index" >= 0 and "normalized_timeline_event"."timestamp_ms" >= 0),
	CONSTRAINT "normalized_timeline_event_actor_check" CHECK ("normalized_timeline_event"."actor_participant_id" is null or "normalized_timeline_event"."actor_participant_id" between 1 and 10),
	CONSTRAINT "normalized_timeline_event_target_check" CHECK ("normalized_timeline_event"."target_participant_id" is null or "normalized_timeline_event"."target_participant_id" between 1 and 10),
	CONSTRAINT "normalized_timeline_event_team_check" CHECK ("normalized_timeline_event"."team_id" is null or "normalized_timeline_event"."team_id" in (100, 200))
);
--> statement-breakpoint
CREATE TABLE "specialist_projection" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"riot_account_id" uuid NOT NULL,
	"platform" "riot_platform" NOT NULL,
	"champion_id" integer NOT NULL,
	"role" "matchup_role" NOT NULL,
	"category" varchar(32) NOT NULL,
	"score_basis_points" integer NOT NULL,
	"confidence_basis_points" integer NOT NULL,
	"sample_size" integer NOT NULL,
	"score_version" varchar(64) NOT NULL,
	"methodology_version" varchar(64) NOT NULL,
	"source_watermark" varchar(128) NOT NULL,
	"generated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "specialist_projection_values_check" CHECK ("specialist_projection"."champion_id" > 0 and "specialist_projection"."score_basis_points" between 0 and 10000 and "specialist_projection"."confidence_basis_points" between 0 and 10000 and "specialist_projection"."sample_size" >= 0),
	CONSTRAINT "specialist_projection_category_check" CHECK ("specialist_projection"."category" in ('pure_otp', 'otp', 'champion_main', 'verified_specialist', 'inactive'))
);
--> statement-breakpoint
ALTER TABLE "champion_mastery_snapshot" ADD CONSTRAINT "champion_mastery_snapshot_platform_account_id_riot_platform_account_id_fk" FOREIGN KEY ("platform_account_id") REFERENCES "public"."riot_platform_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "champion_mastery_snapshot" ADD CONSTRAINT "champion_mastery_snapshot_source_object_id_source_object_id_fk" FOREIGN KEY ("source_object_id") REFERENCES "public"."source_object"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "normalized_item_path" ADD CONSTRAINT "normalized_item_path_match_id_normalized_match_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."normalized_match"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "normalized_match_participant" ADD CONSTRAINT "normalized_match_participant_match_id_normalized_match_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."normalized_match"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "normalized_match_participant" ADD CONSTRAINT "normalized_match_participant_riot_account_id_riot_account_id_fk" FOREIGN KEY ("riot_account_id") REFERENCES "public"."riot_account"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "normalized_match" ADD CONSTRAINT "normalized_match_source_object_id_source_object_id_fk" FOREIGN KEY ("source_object_id") REFERENCES "public"."source_object"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "normalized_timeline_event" ADD CONSTRAINT "normalized_timeline_event_match_id_normalized_match_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."normalized_match"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "specialist_projection" ADD CONSTRAINT "specialist_projection_riot_account_id_riot_account_id_fk" FOREIGN KEY ("riot_account_id") REFERENCES "public"."riot_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "champion_mastery_observation_uidx" ON "champion_mastery_snapshot" USING btree ("platform_account_id","champion_id","observed_at");--> statement-breakpoint
CREATE INDEX "champion_mastery_current_idx" ON "champion_mastery_snapshot" USING btree ("platform_account_id","observed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "champion_role_aggregate_cohort_uidx" ON "champion_role_aggregate" USING btree ("champion_id","role","platform","patch_range","rank_band","methodology_version");--> statement-breakpoint
CREATE INDEX "champion_role_aggregate_lookup_idx" ON "champion_role_aggregate" USING btree ("champion_id","role","generated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "matchup_aggregate_cohort_uidx" ON "matchup_aggregate" USING btree ("champion_id","opponent_champion_id","role","platform","patch_range","rank_band","methodology_version");--> statement-breakpoint
CREATE INDEX "matchup_aggregate_lookup_idx" ON "matchup_aggregate" USING btree ("champion_id","opponent_champion_id","role","generated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "normalized_match_participant_subject_uidx" ON "normalized_match_participant" USING btree ("match_id","subject_lookup_hash");--> statement-breakpoint
CREATE INDEX "normalized_match_participant_cohort_idx" ON "normalized_match_participant" USING btree ("champion_id","role","win");--> statement-breakpoint
CREATE INDEX "normalized_match_participant_account_idx" ON "normalized_match_participant" USING btree ("riot_account_id","match_id");--> statement-breakpoint
CREATE UNIQUE INDEX "normalized_match_public_id_uidx" ON "normalized_match" USING btree ("public_id");--> statement-breakpoint
CREATE UNIQUE INDEX "normalized_match_riot_lookup_uidx" ON "normalized_match" USING btree ("riot_match_id_lookup_hash");--> statement-breakpoint
CREATE INDEX "normalized_match_platform_started_idx" ON "normalized_match" USING btree ("platform","game_started_at");--> statement-breakpoint
CREATE INDEX "normalized_match_patch_queue_idx" ON "normalized_match" USING btree ("game_version","queue_id","game_started_at");--> statement-breakpoint
CREATE UNIQUE INDEX "normalized_timeline_event_index_uidx" ON "normalized_timeline_event" USING btree ("match_id","event_index");--> statement-breakpoint
CREATE INDEX "normalized_timeline_event_type_time_idx" ON "normalized_timeline_event" USING btree ("match_id","event_type","timestamp_ms");--> statement-breakpoint
CREATE UNIQUE INDEX "specialist_projection_version_uidx" ON "specialist_projection" USING btree ("riot_account_id","platform","champion_id","role","score_version");--> statement-breakpoint
CREATE INDEX "specialist_projection_board_idx" ON "specialist_projection" USING btree ("platform","champion_id","role","score_basis_points");