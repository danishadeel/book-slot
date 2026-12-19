CREATE TYPE "public"."booking_event_type" AS ENUM('created', 'moved', 'cancelled', 'paid', 'unpaid', 'no_show', 'no_show_undone', 'notes');--> statement-breakpoint
CREATE TABLE "booking_event" (
	"id" serial PRIMARY KEY NOT NULL,
	"booking_id" uuid NOT NULL,
	"actor_id" text,
	"type" "booking_event_type" NOT NULL,
	"detail" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "booking_event" ADD CONSTRAINT "booking_event_booking_id_booking_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."booking"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_event" ADD CONSTRAINT "booking_event_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "booking_event_booking_idx" ON "booking_event" USING btree ("booking_id");--> statement-breakpoint
-- Bookings made before this table existed start their history here.
INSERT INTO "booking_event" ("booking_id", "actor_id", "type", "created_at") SELECT "id", "created_by", 'created', "created_at" FROM "booking";--> statement-breakpoint
-- "completed" is no longer stored: a booked game that is over counts as played.
UPDATE "booking" SET "status" = 'booked' WHERE "status" = 'completed';
