ALTER TABLE "poll_options" ADD COLUMN "created_by" uuid;--> statement-breakpoint
ALTER TABLE "polls" ADD COLUMN "allow_custom_options" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "trip_info" ADD COLUMN "arrival_slots" jsonb;--> statement-breakpoint
ALTER TABLE "trip_info" ADD COLUMN "departure_slots" jsonb;--> statement-breakpoint
ALTER TABLE "poll_options" ADD CONSTRAINT "poll_options_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;