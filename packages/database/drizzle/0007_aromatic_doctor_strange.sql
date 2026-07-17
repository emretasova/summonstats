DROP INDEX "deletion_request_subject_idx";--> statement-breakpoint
CREATE UNIQUE INDEX "deletion_request_subject_uidx" ON "deletion_request" USING btree ("subject_lookup_hash");--> statement-breakpoint
CREATE INDEX "deletion_request_status_idx" ON "deletion_request" USING btree ("status","updated_at");