"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { formatMinute } from "@/lib/club";
import { cancelOwnBooking, reserveCourt } from "./bookings";
import { getCurrentUser } from "./dal";
import { getBookingDay, getClubSettings } from "./queries";

const SIGN_IN = "Please sign in again.";

const bookSchema = z.object({
  date: z.iso.date(),
  length: z.number().int(),
  courtId: z.uuid(),
  start: z.string(),
});

/** Book a court for the signed-in user. Opens the new booking, or returns why it wasn't possible. */
export async function createBooking(input: z.input<typeof bookSchema>): Promise<{ error: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: SIGN_IN };
  const parsed = bookSchema.safeParse(input);
  if (!parsed.success) return { error: "Something is missing. Pick a time again." };
  const { date, length, courtId, start } = parsed.data;

  // Work out the slot and the price again here: never trust what the browser sends.
  const day = await getBookingDay({ date, length });
  const slot = day.date === date && day.length === length ? day.rows.find((r) => formatMinute(r.minute) === start) : undefined;
  const cell = slot?.cells.find((c) => c.courtId === courtId);

  const result = slot && cell?.free
    ? await reserveCourt(
        db,
        { courtId, playerId: user.id, createdBy: user.id, startsAt: slot.startsAt, endsAt: slot.endsAt, price: cell.price },
        user.role === "player" ? day.settings.maxUpcomingBookings : null,
      )
    : { error: "This time isn't free any more. Pick another." };

  refresh(); // show the current grid, also on the way back
  if ("error" in result) return result;
  redirect(`/bookings/${result.id}?booked=1`);
}

export async function cancelBooking(id: string): Promise<{ error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: SIGN_IN };
  if (!z.uuid().safeParse(id).success) return { error: "Booking not found." };

  const { cancelCutoffHours } = await getClubSettings();
  const cancelled = await cancelOwnBooking(db, { id, playerId: user.id, cutoffHours: cancelCutoffHours });
  refresh();
  return cancelled ? {} : { error: "This booking can't be cancelled online any more. Please call the club." };
}
