// Booking writes. They take the database as an argument so the tests can run them on an in-memory one.
// Permissions and slot checks happen in actions.ts: don't call these from anywhere else without them.
import { and, eq, gt, gte } from "drizzle-orm";
import type { DB } from "@/db/client";
import { booking, user } from "@/db/schema";

const isExclusionViolation = (e: unknown) => {
  const err = e as { code?: string; cause?: { code?: string } };
  return (err.cause?.code ?? err.code) === "23P01";
};

/** Save a booking. `maxUpcoming: null` skips the player limits (staff and admins). */
export async function reserveCourt(
  db: DB,
  b: { courtId: string; playerId: string; startsAt: Date; endsAt: Date; price: number },
  maxUpcoming: number | null,
  now = new Date(),
): Promise<{ id: string } | { error: string }> {
  try {
    return await db.transaction(async (tx) => {
      if (maxUpcoming !== null) {
        // Lock the player's row: two requests at once can't both pass the limits.
        await tx.select({ id: user.id }).from(user).where(eq(user.id, b.playerId)).for("update");
        const mine = await tx
          .select({ startsAt: booking.startsAt, endsAt: booking.endsAt })
          .from(booking)
          .where(and(eq(booking.playerId, b.playerId), eq(booking.status, "booked"), gt(booking.endsAt, now)));
        if (mine.some((m) => m.startsAt < b.endsAt && m.endsAt > b.startsAt)) {
          return { error: "You already have a court at that time." };
        }
        if (mine.length >= maxUpcoming) {
          return { error: `You can hold ${maxUpcoming} upcoming bookings at most. Play or cancel one first.` };
        }
      }
      const [row] = await tx.insert(booking).values({ ...b, createdBy: b.playerId }).returning({ id: booking.id });
      return row!;
    });
  } catch (e) {
    // The EXCLUDE constraint catches two people booking the same court at the same moment.
    if (isExclusionViolation(e)) return { error: "Someone just booked this time. Pick another." };
    throw e;
  }
}

/** Cancel a player's own booking. False when it isn't theirs, isn't active or is past the cut-off. */
export async function cancelOwnBooking(
  db: DB,
  b: { id: string; playerId: string; cutoffHours: number },
  now = new Date(),
) {
  const rows = await db
    .update(booking)
    .set({ status: "cancelled", cancelledAt: now, updatedAt: now })
    .where(
      and(
        eq(booking.id, b.id),
        eq(booking.playerId, b.playerId),
        eq(booking.status, "booked"),
        gte(booking.startsAt, new Date(+now + b.cutoffHours * 3_600_000)),
      ),
    )
    .returning({ id: booking.id });
  return rows.length > 0;
}
