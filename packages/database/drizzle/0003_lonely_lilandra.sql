ALTER TABLE "job_run" ADD COLUMN "dispatch_attempt" smallint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "job_run" ADD COLUMN "dispatch_max_attempts" smallint DEFAULT 10 NOT NULL;--> statement-breakpoint
ALTER TABLE "job_run" ADD COLUMN "dispatch_available_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "job_run" ADD COLUMN "dispatch_lease_expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "job_run" ADD COLUMN "dispatch_token_hash" varchar(64);--> statement-breakpoint
ALTER TABLE "job_run" ADD COLUMN "dispatch_safe_error_code" varchar(64);--> statement-breakpoint
ALTER TABLE "job_run" ADD COLUMN "dispatch_error_fingerprint" varchar(64);--> statement-breakpoint
ALTER TABLE "job_run" ADD COLUMN "dispatched_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "job_run" ADD COLUMN "bull_job_id" varchar(128);--> statement-breakpoint
CREATE INDEX "job_run_dispatch_idx" ON "job_run" USING btree ("queue","dispatched_at","dispatch_available_at");--> statement-breakpoint
ALTER TABLE "job_run" ADD CONSTRAINT "job_run_dispatch_attempt_check" CHECK ("job_run"."dispatch_attempt" >= 0 and "job_run"."dispatch_attempt" <= "job_run"."dispatch_max_attempts" and "job_run"."dispatch_max_attempts" > 0);--> statement-breakpoint
ALTER TABLE "job_run" ADD CONSTRAINT "job_run_dispatch_lease_check" CHECK ((
        ("job_run"."dispatch_lease_expires_at" is null and "job_run"."dispatch_token_hash" is null)
        or
        ("job_run"."dispatch_lease_expires_at" is not null and length("job_run"."dispatch_token_hash") = 64)
      ));--> statement-breakpoint
ALTER TABLE "job_run" ADD CONSTRAINT "job_run_dispatch_receipt_check" CHECK ((
        ("job_run"."dispatched_at" is null and "job_run"."bull_job_id" is null)
        or
        ("job_run"."dispatched_at" is not null and "job_run"."bull_job_id" is not null and "job_run"."dispatch_lease_expires_at" is null and "job_run"."dispatch_token_hash" is null)
      ));