// Booking writes. They take the database as an argument so the tests can run them on an in-memory one.
// Permissions and slot checks happen in actions.ts and desk-actions.ts: don't call these from anywhere else without them.
//
// Locks, always in this order: court, then booking. Bookings share a court's lock, a closure takes it alone,
// so a court can't be booked and closed at the same moment.
import { and, asc, eq, gt, gte, inArray, isNull, lt, lte, ne, or, sql } from "drizzle-orm";
import type { DB } from "@/db/client";
import { booking, bookingEvent, closure, court, user, type PaymentMethod } from "@/db/schema";
import { formatMoney } from "@/lib/club";
import { clubWhen } from "@/lib/dates";

type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
type Slot = { courtId: string; startsAt: Date; endsAt: Date };

const CLOSED = { error: "The court is closed at that time. Pick another." };
const CHANGED = { error: "This booking has just changed, so that isn't possible any more." };

const isExclusionViolation = (e: unknown) => {
  const err = e as { code?: string; cause?: { code?: string } };
  return (err.cause?.code ?? err.code) === "23P01";
};

/** Run a transaction. The EXCLUDE constraint catches two games on the same court at the same time. */
async function guarded<T>(db: DB, taken: string, run: (tx: Tx) => Promise<T>) {
  try {
    return await db.transaction(run);
  } catch (e) {
    if (isExclusionViolation(e)) return { error: taken };
    throw e;
  }
}

/** Whether a closure covers the slot. Locks the court, so nobody can close it until we are done. */
async function isClosed(tx: Tx, s: Slot) {
  await tx.select({ id: court.id }).from(court).where(eq(court.id, s.courtId)).for("share");
  const rows = await tx
    .select({ id: closure.id })
    .from(closure)
    .where(
      and(
        or(isNull(closure.courtId), eq(closure.courtId, s.courtId)),
        lt(closure.startsAt, s.endsAt),
        gt(closure.endsAt, s.startsAt),
      ),
    )
    .limit(1);
  return rows.length > 0;
}

/** Save a booking for a player or a walk-in guest. `maxUpcoming: null` skips the player limits (staff and admins). */
export async function reserveCourt(
  db: DB,
  b: Slot & { price: number; createdBy: string } & (
    | { playerId: string }
    | { playerId: null; guestName: string; guestPhone: string | null }
  ),
  maxUpcoming: number | null,
  now = new Date(),
): Promise<{ id: string } | { error: string }> {
  return guarded(db, "Someone just booked this time. Pick another.", async (tx) => {
    if (await isClosed(tx, b)) return CLOSED;
    if (maxUpcoming !== null && b.playerId) {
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
    const [row] = await tx.insert(booking).values(b).returning({ id: booking.id });
    await tx.insert(bookingEvent).values({ bookingId: row!.id, actorId: b.createdBy, type: "created" });
    return row!;
  });
}

/** Cancel a player's own booking. False when it isn't theirs, isn't active or is past the cut-off. */
export async function cancelOwnBooking(
  db: DB,
  b: { id: string; playerId: string; cutoffHours: number },
  now = new Date(),
) {
  return db.transaction(async (tx) => {
    const rows = await tx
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
    if (rows.length) await tx.insert(bookingEvent).values({ bookingId: b.id, actorId: b.playerId, type: "cancelled" });
    return rows.length > 0;
  });
}

/** Move a booking to another time, length or court. A booking that is already paid keeps its price. */
export async function moveBooking(
  db: DB,
  m: Slot & { id: string; actorId: string; price: number; keepPrice: boolean },
  now = new Date(),
): Promise<{ error?: string }> {
  return guarded(db, "Someone already has this court at that time. Pick another.", async (tx) => {
    if (await isClosed(tx, m)) return CLOSED;
    const [old] = await tx
      .select({
        startsAt: booking.startsAt, endsAt: booking.endsAt, courtName: court.name,
        price: booking.price, paymentStatus: booking.paymentStatus,
      })
      .from(booking)
      .innerJoin(court, eq(court.id, booking.courtId))
      .where(and(eq(booking.id, m.id), eq(booking.status, "booked")))
      .for("update", { of: booking });
    if (!old) return CHANGED;

    const price = m.keepPrice || old.paymentStatus === "paid" ? old.price : m.price;
    await tx
      .update(booking)
      .set({ courtId: m.courtId, startsAt: m.startsAt, endsAt: m.endsAt, price, updatedAt: now })
      .where(eq(booking.id, m.id));

    const [target] = await tx.select({ name: court.name }).from(court).where(eq(court.id, m.courtId));
    const describe = (name: string, s: { startsAt: Date; endsAt: Date }, p: number) =>
      `${name}, ${clubWhen(s.startsAt, s.endsAt)}, ${formatMoney(p)}`;
    await tx.insert(bookingEvent).values({
      bookingId: m.id, actorId: m.actorId, type: "moved",
      detail: `${describe(old.courtName, old, old.price)} → ${describe(target!.name, m, price)}`,
    });
    return {};
  });
}

export type BookingChange =
  | { type: "cancelled"; reason: string }
  | { type: "paid"; method: PaymentMethod }
  | { type: "unpaid" }
  | { type: "no_show" }
  | { type: "no_show_undone" }
  | { type: "notes"; notes: string };

/** Everything staff can do to a booking except moving it. Refused when the booking isn't in the right state any more. */
export async function changeBooking(
  db: DB,
  id: string,
  actorId: string,
  change: BookingChange,
  now = new Date(),
): Promise<{ error?: string }> {
  const { set, when, detail = "" } = effectOf(change, now);
  return guarded(db, "The court was given to someone else at that time.", async (tx) => {
    if (change.type === "no_show_undone") {
      // A no-show frees the court, so taking it back needs the court to be open and free again.
      const [b] = await tx.select().from(booking).where(eq(booking.id, id));
      if (b && (await isClosed(tx, b))) return { error: "The court is closed at that time now." };
    }
    const rows = await tx
      .update(booking)
      .set({ ...set, updatedAt: now })
      .where(and(eq(booking.id, id), when))
      .returning({ price: booking.price });
    if (!rows.length) return CHANGED;
    await tx.insert(bookingEvent).values({
      bookingId: id, actorId, type: change.type,
      detail: change.type === "paid" ? `${formatMoney(rows[0]!.price)}, ${change.method}` : detail,
    });
    return {};
  });
}

function effectOf(change: BookingChange, now: Date) {
  switch (change.type) {
    case "cancelled":
      return {
        set: { status: "cancelled" as const, cancelledAt: now, cancelReason: change.reason || null },
        when: and(eq(booking.status, "booked"), gt(booking.endsAt, now)),
        detail: change.reason,
      };
    case "paid":
      return {
        set: { paymentStatus: "paid" as const, paymentMethod: change.method, paidAt: now },
        when: and(eq(booking.paymentStatus, "unpaid"), ne(booking.status, "cancelled")),
      };
    case "unpaid":
      return {
        set: { paymentStatus: "unpaid" as const, paymentMethod: null, paidAt: null },
        when: eq(booking.paymentStatus, "paid"),
      };
    case "no_show":
      return { set: { status: "no_show" as const }, when: and(eq(booking.status, "booked"), lte(booking.startsAt, now)) };
    case "no_show_undone":
      return { set: { status: "booked" as const }, when: eq(booking.status, "no_show") };
    case "notes":
      return { set: { notes: change.notes }, when: undefined, detail: change.notes };
  }
}

/**
 * Close a court, or the whole club when `courtId` is null. Bookings in the way are cancelled in the same transaction,
 * but only those in `cancelIds`: if there is any other, nothing is saved and the caller must ask again.
 */
export async function closeCourt(
  db: DB,
  c: { courtId: string | null; startsAt: Date; endsAt: Date; reason: string; actorId: string; cancelIds: string[] },
  now = new Date(),
) {
  return db.transaction(async (tx) => {
    const ofCourt = c.courtId ? eq(court.id, c.courtId) : undefined;
    await tx.select({ id: court.id }).from(court).where(ofCourt).orderBy(asc(court.id)).for("update");

    const affected = await tx
      .select({
        id: booking.id,
        courtName: court.name,
        name: sql<string>`coalesce(${user.name}, ${booking.guestName})`,
        phone: sql<string | null>`coalesce(${user.phone}, ${booking.guestPhone})`,
        startsAt: booking.startsAt,
        endsAt: booking.endsAt,
        price: booking.price,
        paymentStatus: booking.paymentStatus,
      })
      .from(booking)
      .innerJoin(court, eq(court.id, booking.courtId))
      .leftJoin(user, eq(user.id, booking.playerId))
      .where(
        and(
          ofCourt,
          eq(booking.status, "booked"),
          gt(booking.endsAt, now), // games already played stay as they are
          lt(booking.startsAt, c.endsAt),
          gt(booking.endsAt, c.startsAt),
        ),
      )
      .orderBy(asc(booking.startsAt))
      .for("update", { of: booking });
    if (affected.some((b) => !c.cancelIds.includes(b.id))) return { saved: false, affected };

    await tx.insert(closure).values({
      courtId: c.courtId, startsAt: c.startsAt, endsAt: c.endsAt, reason: c.reason, createdBy: c.actorId,
    });
    if (affected.length) {
      const reason = c.reason ? `Court closed: ${c.reason}` : "Court closed";
      await tx
        .update(booking)
        .set({ status: "cancelled", cancelledAt: now, cancelReason: reason, updatedAt: now })
        .where(inArray(booking.id, affected.map((b) => b.id)));
      await tx.insert(bookingEvent).values(
        affected.map((b) => ({ bookingId: b.id, actorId: c.actorId, type: "cancelled" as const, detail: reason })),
      );
    }
    return { saved: true, affected };
  });
}
