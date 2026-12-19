// Calendar dates are plain "yyyy-MM-dd" strings in the club's time zone.
import { TZDate } from "@date-fns/tz";
import { CLUB_TZ, formatMinute12 } from "./club";

/** Today's date at the club, e.g. "2026-12-15". */
export function clubToday(now = new Date(), tz = CLUB_TZ) {
  const d = new TZDate(now, tz);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** The instant of a club-local date and minute from its midnight. 1560 → 02:00 the next day. */
export function clubInstant(date: string, minute: number, tz = CLUB_TZ) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(+new TZDate(y!, m! - 1, d!, 0, minute, tz));
}

/** Minutes from midnight on the club's clock. */
export function clubMinute(instant: Date, tz = CLUB_TZ) {
  const z = new TZDate(instant, tz);
  return z.getHours() * 60 + z.getMinutes();
}

/** Where an instant sits on a date's clock: 1 am the next morning → 1500. Negative before the date. */
export function minuteOn(date: string, instant: Date, tz = CLUB_TZ) {
  const days = (+toUTC(clubToday(instant, tz)) - +toUTC(date)) / 86_400_000;
  return days * 1440 + clubMinute(instant, tz);
}

/** "7:30 pm" at the club. */
export const clubTime = (instant: Date) => formatMinute12(clubMinute(instant));

/** Doing calendar math at UTC noon keeps a date stable whatever the device's own time zone is. */
export const toUTC = (date: string) => new Date(date + "T12:00:00Z");

export const weekdayOf = (date: string) => toUTC(date).getUTCDay();

export const addDays = (date: string, n: number) => {
  const d = toUTC(date);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export const fmtDate = (date: string, opts: Intl.DateTimeFormatOptions) =>
  toUTC(date).toLocaleDateString("en-GB", { timeZone: "UTC", ...opts });

export const longDate = (date: string) => fmtDate(date, { weekday: "long", day: "numeric", month: "long" });

/** "Wed 16 Dec, 7 pm – 8:30 pm" at the club. */
export const clubWhen = (startsAt: Date, endsAt: Date) =>
  `${fmtDate(clubToday(startsAt), { weekday: "short", day: "numeric", month: "short" })}, ${clubTime(startsAt)} – ${clubTime(endsAt)}`;
