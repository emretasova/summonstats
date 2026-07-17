ALTER TABLE "account_privacy_request" ADD COLUMN "export_content_sha256" varchar(64);--> statement-breakpoint
ALTER TABLE "account_privacy_request" ADD COLUMN "export_byte_length" integer;--> statement-breakpoint
ALTER TABLE "account_privacy_request" ADD COLUMN "export_key_version" integer;--> statement-breakpoint
ALTER TABLE "account_privacy_request" ADD COLUMN "export_deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "audit_log" ADD COLUMN "operation_key" varchar(64);--> statement-breakpoint
CREATE UNIQUE INDEX "audit_log_operation_key_uidx" ON "audit_log" USING btree ("operation_key");--> statement-breakpoint
ALTER TABLE "account_privacy_request" ADD CONSTRAINT "account_privacy_request_export_metadata_check" CHECK ((
        ("account_privacy_request"."request_type" = 'delete' and "account_privacy_request"."export_object_key" is null and "account_privacy_request"."export_expires_at" is null and "account_privacy_request"."export_content_sha256" is null and "account_privacy_request"."export_byte_length" is null and "account_privacy_request"."export_key_version" is null and "account_privacy_request"."export_deleted_at" is null)
        or
        ("account_privacy_request"."request_type" = 'export' and (
          ("account_privacy_request"."export_object_key" is null and "account_privacy_request"."export_expires_at" is null and "account_privacy_request"."export_content_sha256" is null and "account_privacy_request"."export_byte_length" is null and "account_privacy_request"."export_key_version" is null and "account_privacy_request"."export_deleted_at" is null)
          or
          ("account_privacy_request"."export_object_key" is not null and "account_privacy_request"."export_expires_at" is not null and length("account_privacy_request"."export_content_sha256") = 64 and "account_privacy_request"."export_byte_length" > 0 and "account_privacy_request"."export_key_version" > 0 and "account_privacy_request"."export_deleted_at" is null)
          or
          ("account_privacy_request"."export_object_key" is null and "account_privacy_request"."export_expires_at" is null and length("account_privacy_request"."export_content_sha256") = 64 and "account_privacy_request"."export_byte_length" > 0 and "account_privacy_request"."export_key_version" > 0 and "account_privacy_request"."export_deleted_at" is not null)
        ))
      ));--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_operation_key_check" CHECK ("audit_log"."operation_key" is null or length("audit_log"."operation_key") = 64);