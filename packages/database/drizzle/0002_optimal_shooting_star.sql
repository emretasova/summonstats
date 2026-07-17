DROP INDEX "job_run_queue_status_idx";--> statement-breakpoint
ALTER TABLE "job_run" ADD COLUMN "available_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "job_run" ADD COLUMN "lease_expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "job_run" ADD COLUMN "lease_token_hash" varchar(64);--> statement-breakpoint
UPDATE "job_run" SET "status" = 'failed', "safe_error_code" = 'lease_migration_required', "available_at" = now(), "started_at" = null, "updated_at" = now() WHERE "status" = 'running';--> statement-breakpoint
UPDATE "job_run" SET "max_attempts" = "attempt" WHERE "attempt" > "max_attempts";--> statement-breakpoint
CREATE INDEX "job_run_queue_status_idx" ON "job_run" USING btree ("queue","status","available_at");--> statement-breakpoint
ALTER TABLE "job_run" ADD CONSTRAINT "job_run_attempt_bound_check" CHECK ("job_run"."attempt" <= "job_run"."max_attempts");--> statement-breakpoint
ALTER TABLE "job_run" ADD CONSTRAINT "job_run_lease_state_check" CHECK ((
        ("job_run"."status" = 'running' and "job_run"."lease_expires_at" is not null and length("job_run"."lease_token_hash") = 64)
        or
        ("job_run"."status" <> 'running' and "job_run"."lease_expires_at" is null and "job_run"."lease_token_hash" is null)
      ));
