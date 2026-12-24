ALTER TABLE "users" DROP COLUMN "email";--> statement-breakpoint
ALTER TABLE "user_s3_credentials" ADD CONSTRAINT "user_s3_credentials_user_id_unique" UNIQUE("user_id");