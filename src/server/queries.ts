import "server-only";
import {
  and, asc, count, desc, eq, gt, gte, ilike, inArray, lt, lte, ne, notInArray, or, sql, type SQL, type SQLWrapper,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import {
  booking, bookingEvent, closure, clubSettings, court, openingHours, priceBand, priceBandCourt, user,
} from "@/db/schema";
import { addDays, clubInstant, clubToday, weekdayOf } from "@/lib/dates";
import { buildGrid, clubDayRange, currentClubDay } from "@/lib/slots";
import type { BookingStatus } from "@/lib/types";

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

/** What it takes to work out any slot and its price. */
export async function getClubSetup() {
  const [settings, courts, hours, bands] = await Promise.all([
    getClubSettings(), getCourts(), getOpeningHours(), getPriceBands(),
  ]);
  return { settings, courts, hours, bands };
}

/**
 * Everything the booking page needs for one day. A date outside the booking window or an unknown length
 * falls back to the default, so compare the returned `date` and `length` when that matters.
 */
export async function getBookingDay(wanted: { date?: string; length?: number }, now = new Date()) {
  const { settings, courts, hours, bands } = await getClubSetup();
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
  cancelReason: booking.cancelReason,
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

// ---------- Front desk: everyone's bookings. Only for pages and actions that check for staff or admin. ----------

const bookerName = sql<string>`coalesce(${user.name}, ${booking.guestName})`;
const bookerPhone = sql<string | null>`coalesce(${user.phone}, ${booking.guestPhone})`;

/** Match a name, or a phone number however it was typed: "0300 123", "+92 300 123". */
function personMatches(q: string, name: SQLWrapper, phone: SQLWrapper) {
  const digits = q.replace(/\D/g, "").replace(/^(0+|92)/, "");
  return or(
    ilike(name as SQL, `%${q.replace(/[\\%_]/g, "\\$&")}%`),
    digits.length >= 3 ? sql`regexp_replace(${phone}, '[^0-9]', '', 'g') like ${`%${digits}%`}` : undefined,
  );
}

/** Bookings with everything the desk shows about them, history included. */
async function getDeskBookings(where: SQL | undefined) {
  const bookings = await db
    .select({
      ...bookingColumns,
      courtId: booking.courtId,
      name: bookerName,
      phone: bookerPhone,
      isGuest: sql<boolean>`${booking.playerId} is null`,
      paymentMethod: booking.paymentMethod,
      notes: booking.notes,
    })
    .from(booking)
    .innerJoin(court, eq(court.id, booking.courtId))
    .leftJoin(user, eq(user.id, booking.playerId))
    .where(where)
    .orderBy(asc(booking.startsAt));
  if (!bookings.length) return [];

  const actor = alias(user, "actor");
  const events = await db
    .select({
      id: bookingEvent.id, bookingId: bookingEvent.bookingId, type: bookingEvent.type,
      detail: bookingEvent.detail, at: bookingEvent.createdAt, by: actor.name,
    })
    .from(bookingEvent)
    .leftJoin(actor, eq(actor.id, bookingEvent.actorId))
    .where(inArray(bookingEvent.bookingId, bookings.map((b) => b.id)))
    .orderBy(asc(bookingEvent.id));
  return bookings.map((b) => ({ ...b, events: events.filter((e) => e.bookingId === b.id) }));
}
export type DeskBooking = Awaited<ReturnType<typeof getDeskBookings>>[number];

export async function getDeskBooking(id: string) {
  return (await getDeskBookings(eq(booking.id, id)))[0] ?? null;
}

/** One club day at the desk: the linked booking's day, else the wanted date, else today. */
export async function getDeskDay(wanted: { date?: string; bookingId?: string }, now = new Date()) {
  const setup = await getClubSetup();
  const [linked] = wanted.bookingId
    ? await db.select({ startsAt: booking.startsAt }).from(booking).where(eq(booking.id, wanted.bookingId))
    : [];
  const today = currentClubDay(now, setup.hours);
  const date = linked ? currentClubDay(linked.startsAt, setup.hours) : (wanted.date ?? today);
  const [from, to] = clubDayRange(date, setup.hours);
  const [bookings, closures] = await Promise.all([
    getDeskBookings(and(gte(booking.startsAt, from), lt(booking.startsAt, to))),
    db
      .select({
        id: closure.id, courtId: closure.courtId, startsAt: closure.startsAt, endsAt: closure.endsAt, reason: closure.reason,
      })
      .from(closure)
      .where(and(lt(closure.startsAt, to), gt(closure.endsAt, from))),
  ]);
  return { ...setup, today, date, bookings, closures };
}

/** Active players by name or phone, for the desk's search box. */
export async function findPlayers(q: string) {
  return db
    .select({ id: user.id, name: user.name, phone: user.phone })
    .from(user)
    .where(and(eq(user.role, "player"), eq(user.isActive, true), personMatches(q, user.name, user.phone)))
    .orderBy(asc(user.name))
    .limit(20);
}

const PAGE_SIZE = 25;

/** Everyone's bookings, a page at a time. Dates are calendar days at the club; "completed" means booked and over. */
export async function getAllBookings(
  f: { from?: string; to?: string; courtId?: string; status?: BookingStatus; pay?: "paid" | "unpaid"; q?: string; page: number },
  now = new Date(),
) {
  const where = and(
    f.from ? gte(booking.startsAt, clubInstant(f.from, 0)) : undefined,
    f.to ? lt(booking.startsAt, clubInstant(addDays(f.to, 1), 0)) : undefined,
    f.courtId ? eq(booking.courtId, f.courtId) : undefined,
    f.status === "booked" ? and(eq(booking.status, "booked"), gt(booking.endsAt, now))
      : f.status === "completed" ? and(eq(booking.status, "booked"), lte(booking.endsAt, now))
      : f.status ? eq(booking.status, f.status)
      : undefined,
    f.pay ? eq(booking.paymentStatus, f.pay) : undefined,
    f.q ? personMatches(f.q, bookerName, bookerPhone) : undefined,
  );
  const [total] = await db
    .select({ n: count() })
    .from(booking)
    .leftJoin(user, eq(user.id, booking.playerId))
    .where(where);
  const pages = Math.max(1, Math.ceil(total!.n / PAGE_SIZE));
  const page = Math.min(f.page, pages);
  // From a date: what comes next first. Otherwise the latest first.
  const order = f.from ? asc : desc;
  const bookings = await db
    .select({ ...bookingColumns, name: bookerName, phone: bookerPhone })
    .from(booking)
    .innerJoin(court, eq(court.id, booking.courtId))
    .leftJoin(user, eq(user.id, booking.playerId))
    .where(where)
    .orderBy(order(booking.startsAt), order(booking.id))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  return { bookings, total: total!.n, page, pages };
}
