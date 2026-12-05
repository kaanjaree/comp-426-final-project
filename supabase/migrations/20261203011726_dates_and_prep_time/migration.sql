ALTER TABLE "inventory_items" ALTER COLUMN "purchase_date" SET DATA TYPE date USING "purchase_date"::date;--> statement-breakpoint
ALTER TABLE "inventory_items" ALTER COLUMN "expiration_date" SET DATA TYPE date USING "expiration_date"::date;--> statement-breakpoint
ALTER TABLE "meal_plans" ALTER COLUMN "planned_for" SET DATA TYPE date USING "planned_for"::date;--> statement-breakpoint
ALTER TABLE "recipes" ALTER COLUMN "prep_time_minutes" SET DATA TYPE integer USING "prep_time_minutes"::integer;