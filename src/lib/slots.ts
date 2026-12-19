// Free-slot engine: pure functions, so every rule can be tested without a database.
import { CLUB_TZ } from "./club";
import { addDays, clubInstant, clubMinute, clubToday, weekdayOf } from "./dates";
import { priceFor, type Band } from "./pricing";

export type Hours = { isClosed: boolean; openMinute: number; closeMinute: number } | null;
/** A booking or a closure. `courtId: null` blocks the whole club. */
export type Busy = { courtId: string | null; startsAt: Date; endsAt: Date };

/**
 * The day the club is working on now: at 1 am it is still yesterday's, if yesterday closes at 2 am.
 * `hours` is indexed by weekday (0 = Sunday).
 */
export function currentClubDay(now: Date, hours: Hours[], tz = CLUB_TZ) {
  const today = clubToday(now, tz);
  const yesterday = addDays(today, -1);
  const h = hours[weekdayOf(yesterday)];
  return h && !h.isClosed && now < clubInstant(yesterday, h.closeMinute, tz) ? yesterday : today;
}

/** First and last instant of a club day: [from, to). `hours` is indexed by weekday. */
export function clubDayRange(date: string, hours: Hours[], tz = CLUB_TZ): [Date, Date] {
  const dayStart = (d: string) => {
    const before = hours[weekdayOf(addDays(d, -1))];
    return clubInstant(d, before && !before.isClosed ? Math.max(0, before.closeMinute - 1440) : 0, tz);
  };
  return [dayStart(date), dayStart(addDays(date, 1))];
}

/** Every start time still to come on a club day, with each court's price and whether it is free. */
export function buildGrid<C extends { id: string; pricePerHour: number }>({
  date, hours, step, length, courts, bands, busy, now, tz = CLUB_TZ,
}: {
  date: string;
  hours: Hours;
  step: number;
  length: number;
  courts: C[];
  bands: Band[];
  busy: Busy[];
  now: Date;
  tz?: string;
}) {
  if (!hours || hours.isClosed) return [];
  const weekday = weekdayOf(date);
  const closesAt = clubInstant(date, hours.closeMinute, tz);
  const rows = [];

  for (let minute = hours.openMinute; minute + length <= hours.closeMinute; minute += step) {
    const startsAt = clubInstant(date, minute, tz);
    const endsAt = new Date(+startsAt + length * 60_000);
    // When clocks go forward an hour doesn't exist: skip its start times.
    if (startsAt <= now || endsAt > closesAt || clubMinute(startsAt, tz) !== minute % 1440) continue;
    rows.push({
      minute,
      startsAt,
      endsAt,
      cells: courts.map((court) => ({
        courtId: court.id,
        price: priceFor({ court, weekday, start: minute, length, bands }),
        free: !busy.some((b) => (b.courtId ?? court.id) === court.id && b.startsAt < endsAt && b.endsAt > startsAt),
      })),
    });
  }
  return rows;
}

/** Start times the front desk can use on one court: also games that have started, but not ones that are over. */
export function deskSlots({ court, now, length, ...day }: {
  date: string;
  hours: Hours;
  step: number;
  length: number;
  court: { id: string; pricePerHour: number };
  bands: Band[];
  now: Date;
}) {
  const rows = buildGrid({ ...day, length, courts: [court], busy: [], now: new Date(+now - length * 60_000) });
  return rows.map(({ minute, startsAt, endsAt, cells }) => ({ minute, startsAt, endsAt, price: cells[0]!.price }));
}

/** Last moment a player can cancel online. */
export const cancelDeadline = (startsAt: Date, cutoffHours: number) => new Date(+startsAt - cutoffHours * 3_600_000);
