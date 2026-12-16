import "server-only";
import { and, asc, desc, eq, gt, lt, lte, ne, notInArray, or } from "drizzle-orm";
import { db } from "@/db";
import { booking, closure, clubSettings, court, openingHours, priceBand, priceBandCourt } from "@/db/schema";
import { addDays, clubInstant, clubToday, weekdayOf } from "@/lib/dates";
import { buildGrid, currentClubDay } from "@/lib/slots";

export async function getClubSettings() {
  const [row] = await db.select().from(clubSettings).where(eq(clubSettings.id, 1));
  if (!row) throw new Error("Club settings are missing. Run `npm run db:seed`.");
  return row;
}

export async function getCourts({ activeOnly = true } = {}) {
  const rows = await db.select().from(court).orderBy(asc(court.sortOrder), asc(court.name));
  return activeOnly ? rows.filter((c) => c.isActive) : rows;
}

/** Opening hours indexed by weekday (0 = Sunday). A missing day counts as closed. */
export async function getOpeningHours() {
  const rows = await db.select().from(openingHours);
  return Array.from({ length: 7 }, (_, weekday) => rows.find((r) => r.weekday === weekday) ?? null);
}

export async function getPriceBands() {
  const bands = await db.select().from(priceBand).orderBy(asc(priceBand.sortOrder), asc(priceBand.id));
  const prices = await db.select().from(priceBandCourt);
  return bands.map((b) => ({
    ...b,
    prices: Object.fromEntries(prices.filter((p) => p.bandId === b.id).map((p) => [p.courtId, p.pricePerHour])),
  }));
}

/**
 * Everything the booking page needs for one day. A date outside the booking window or an unknown length
 * falls back to the default, so compare the returned `date` and `length` when that matters.
 */
export async function getBookingDay(wanted: { date?: string; length?: number }, now = new Date()) {
  const [settings, courts, hours, bands] = await Promise.all([
    getClubSettings(), getCourts(), getOpeningHours(), getPriceBands(),
  ]);
  const last = addDays(clubToday(now), settings.bookingWindowDays);
  const dates: string[] = [];
  for (let d = currentClubDay(now, hours); d <= last; d = addDays(d, 1)) dates.push(d);

  const date = dates.find((d) => d === wanted.date) ?? dates[0]!;
  const length = settings.durations.find((n) => n === wanted.length) ?? settings.defaultDuration;

  const from = clubInstant(date, 0);
  const to = clubInstant(date, 2 * 1440); // opening hours can run into the next morning
  const [bookings, closures] = await Promise.all([
    db
      .select({ courtId: booking.courtId, startsAt: booking.startsAt, endsAt: booking.endsAt })
      .from(booking)
      .where(and(notInArray(booking.status, ["cancelled", "no_show"]), lt(booking.startsAt, to), gt(booking.endsAt, from))),
    db
      .select({ courtId: closure.courtId, startsAt: closure.startsAt, endsAt: closure.endsAt })
      .from(closure)
      .where(and(lt(closure.startsAt, to), gt(closure.endsAt, from))),
  ]);

  const rows = buildGrid({
    date, length, courts, bands, now,
    hours: hours[weekdayOf(date)] ?? null,
    step: settings.slotStepMinutes,
    busy: [...bookings, ...closures],
  });
  return { settings, courts, dates, date, length, rows };
}

const bookingColumns = {
  id: booking.id,
  courtName: court.name,
  courtKind: court.kind,
  startsAt: booking.startsAt,
  endsAt: booking.endsAt,
  status: booking.status,
  price: booking.price,
  paymentStatus: booking.paymentStatus,
};

/** A player's own bookings. Upcoming = booked and not finished yet; everything else is past. */
export async function getMyBookings(playerId: string, tab: "upcoming" | "past", now = new Date()) {
  const query = db.select(bookingColumns).from(booking).innerJoin(court, eq(court.id, booking.courtId));
  if (tab === "upcoming") {
    return query
      .where(and(eq(booking.playerId, playerId), eq(booking.status, "booked"), gt(booking.endsAt, now)))
      .orderBy(asc(booking.startsAt));
  }
  // shortcut: only the latest 50 past bookings, add paging when players ask for older ones
  return query
    .where(and(eq(booking.playerId, playerId), or(ne(booking.status, "booked"), lte(booking.endsAt, now))))
    .orderBy(desc(booking.startsAt))
    .limit(50);
}

export async function getMyBooking(playerId: string, id: string) {
  const [row] = await db
    .select(bookingColumns)
    .from(booking)
    .innerJoin(court, eq(court.id, booking.courtId))
    .where(and(eq(booking.id, id), eq(booking.playerId, playerId)));
  return row ?? null;
}
