-- A court can never have two active bookings whose time ranges overlap.
-- Two people booking the same slot at the same moment: one commits, the other fails with SQLSTATE 23P01.
-- Cancelled and no-show bookings free the court.
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE "booking"
  ADD CONSTRAINT "booking_no_overlap"
  EXCLUDE USING gist (
    "court_id" WITH =,
    tstzrange("starts_at", "ends_at", '[)') WITH &&
  )
  WHERE ("status" NOT IN ('cancelled', 'no_show'));
--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_valid_range" CHECK ("ends_at" > "starts_at");
--> statement-breakpoint
-- Every booking belongs to a player account or names a walk-in guest.
ALTER TABLE "booking" ADD CONSTRAINT "booking_has_player" CHECK ("player_id" IS NOT NULL OR length(trim("guest_name")) > 0);
--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_price_ok" CHECK ("price" >= 0);
--> statement-breakpoint
ALTER TABLE "closure" ADD CONSTRAINT "closure_valid_range" CHECK ("ends_at" > "starts_at");
--> statement-breakpoint
ALTER TABLE "club_settings" ADD CONSTRAINT "club_settings_single_row" CHECK ("id" = 1);
--> statement-breakpoint
-- Hours are minutes from the day's midnight; closing may run up to 06:00 the next morning (1800).
ALTER TABLE "opening_hours" ADD CONSTRAINT "opening_hours_valid" CHECK (
  "weekday" BETWEEN 0 AND 6 AND "open_minute" >= 0 AND "open_minute" < 1440
  AND "close_minute" > "open_minute" AND "close_minute" <= 1800
);
--> statement-breakpoint
ALTER TABLE "price_band" ADD CONSTRAINT "price_band_valid" CHECK (
  "start_minute" >= 0 AND "start_minute" < 1440 AND "end_minute" > "start_minute" AND "end_minute" <= 1800
);
--> statement-breakpoint
ALTER TABLE "court" ADD CONSTRAINT "court_price_ok" CHECK ("price_per_hour" >= 0);
--> statement-breakpoint
ALTER TABLE "price_band_court" ADD CONSTRAINT "price_band_court_price_ok" CHECK ("price_per_hour" >= 0);
