CREATE TABLE "item_meals" (
	"item_id" uuid NOT NULL,
	"meal_id" uuid NOT NULL,
	CONSTRAINT "item_meals_item_id_meal_id_pk" PRIMARY KEY("item_id","meal_id")
);
--> statement-breakpoint
ALTER TABLE "item_meals" ADD CONSTRAINT "item_meals_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_meals" ADD CONSTRAINT "item_meals_meal_id_meals_id_fk" FOREIGN KEY ("meal_id") REFERENCES "public"."meals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
INSERT INTO "item_meals" ("item_id", "meal_id")
SELECT "id", "meal_id" FROM "items" WHERE "meal_id" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "items" DROP CONSTRAINT "items_meal_id_meals_id_fk";
--> statement-breakpoint
ALTER TABLE "items" DROP COLUMN "meal_id";
