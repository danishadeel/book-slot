// Calendar dates are plain "yyyy-MM-dd" strings in the club's time zone.
import { TZDate } from "@date-fns/tz";
import { CLUB_TZ } from "./club";

/** Today's date at the club, e.g. "2026-12-15". */
export function clubToday(now = new Date()) {
  const d = new TZDate(now, CLUB_TZ);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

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
