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

/** Last moment a player can cancel online. */
export const cancelDeadline = (startsAt: Date, cutoffHours: number) => new Date(+startsAt - cutoffHours * 3_600_000);
