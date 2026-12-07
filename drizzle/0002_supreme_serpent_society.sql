DROP TABLE "item_checks" CASCADE;--> statement-breakpoint
ALTER TABLE "items" DROP COLUMN "scope";--> statement-breakpoint
DROP TYPE "public"."item_scope";