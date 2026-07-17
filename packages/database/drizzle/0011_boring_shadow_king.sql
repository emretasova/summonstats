ALTER TABLE "job_run" ADD COLUMN "public_id" varchar(68) DEFAULT ('sts_' || replace(gen_random_uuid()::text, '-', '')) NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "job_run_public_id_uidx" ON "job_run" USING btree ("public_id");--> statement-breakpoint
ALTER TABLE "job_run" ADD CONSTRAINT "job_run_public_id_check" CHECK ("job_run"."public_id" ~ '^sts_[A-Za-z0-9_-]{8,64}$');