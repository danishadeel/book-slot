import { describe, expect, it } from "vitest";
import { formatMinute } from "./club";
import { clubInstant, minuteOn } from "./dates";
import { buildGrid, cancelDeadline, clubDayRange, currentClubDay, deskSlots, type Busy } from "./slots";

const TZ = "Asia/Karachi"; // UTC+5, no daylight saving
const courts = [{ id: "a", pricePerHour: 8000 }, { id: "b", pricePerHour: 6000 }];
const hours = { isClosed: false, openMinute: 420, closeMinute: 1560 }; // 07:00 – 02:00
const DATE = "2026-12-16";
const at = (minute: number, date = DATE) => clubInstant(date, minute, TZ);

const grid = (over: Partial<Parameters<typeof buildGrid>[0]> = {}) =>
  buildGrid({ date: DATE, hours, step: 30, length: 90, courts, bands: [], busy: [], now: at(0), tz: TZ, ...over });
const starts = (rows: ReturnType<typeof grid>) => rows.map((r) => formatMinute(r.minute));
const freeOn = (court: string, busy: Busy[]) =>
  starts(grid({ busy }).filter((r) => r.cells.find((c) => c.courtId === court)!.free));

describe("buildGrid", () => {
  it("runs past midnight and ends by closing time", () => {
    const rows = grid();
    expect(starts(rows)[0]).toBe("07:00");
    expect(starts(rows).at(-1)).toBe("00:30"); // 90 min, closes 02:00
    // 00:30 on the 16th's grid is really the 17th: 19:30 UTC on the 16th.
    expect(rows.at(-1)!.startsAt.toISOString()).toBe("2026-12-16T19:30:00.000Z");
    expect(starts(grid({ length: 60 })).at(-1)).toBe("01:00");
  });

  it("has no times on a closed day", () => {
    expect(grid({ hours: { ...hours, isClosed: true } })).toEqual([]);
    expect(grid({ hours: null })).toEqual([]);
  });

  it("drops times that have started", () => {
    expect(starts(grid({ now: at(1170) }))[0]).toBe("20:00"); // exactly 19:30 is too late for 19:30
  });

  it("blocks overlapping times on the booked court only; back-to-back games are fine", () => {
    const busy = [{ courtId: "a", startsAt: at(1200), endsAt: at(1290) }]; // 20:00 – 21:30
    const free = freeOn("a", busy);
    expect(free).toContain("18:30"); // ends 20:00
    expect(free).not.toContain("19:00");
    expect(free).not.toContain("21:00");
    expect(free).toContain("21:30");
    expect(freeOn("b", busy)).toContain("20:00");
  });

  it("blocks every court when the whole club is closed for a while", () => {
    const busy = [{ courtId: null, startsAt: at(420), endsAt: at(720) }];
    expect(freeOn("a", busy)[0]).toBe("12:00");
    expect(freeOn("b", busy)[0]).toBe("12:00");
  });

  it("skips start times that don't exist when clocks go forward", () => {
    const ny = "America/New_York"; // 02:00 → 03:00 on 14 March 2027
    const rows = grid({
      date: "2027-03-14", tz: ny, length: 60, hours: { isClosed: false, openMinute: 60, closeMinute: 300 },
      now: new Date("2027-03-01T00:00:00Z"),
    });
    expect(starts(rows)).toEqual(["01:00", "01:30", "03:00", "03:30", "04:00"]);
    expect(new Set(rows.map((r) => +r.startsAt)).size).toBe(rows.length);
  });
});

describe("currentClubDay", () => {
  const week = Array(7).fill(hours);
  it("stays on yesterday until it closes", () => {
    expect(currentClubDay(at(60, "2026-12-17"), week, TZ)).toBe("2026-12-16");
    expect(currentClubDay(at(120, "2026-12-17"), week, TZ)).toBe("2026-12-17");
    expect(currentClubDay(at(600, "2026-12-17"), week, TZ)).toBe("2026-12-17");
  });
});

it("clubDayRange runs from closing time to closing time", () => {
  const week = Array(7).fill(hours);
  expect(clubDayRange(DATE, week, TZ)).toEqual([at(120), at(1560)]);
  week[2] = { ...hours, isClosed: true }; // Tuesday the 15th: nothing runs into Wednesday morning
  expect(clubDayRange(DATE, week, TZ)).toEqual([at(0), at(1560)]);
});

it("minuteOn counts past midnight", () => {
  expect(minuteOn(DATE, at(1500), TZ)).toBe(1500);
  expect(minuteOn(DATE, at(-60), TZ)).toBe(-60);
});

it("deskSlots keeps games that have started, until they are over", () => {
  const slots = (now: number) =>
    deskSlots({ date: DATE, hours, step: 30, length: 90, court: courts[0]!, bands: [], now: at(now) }).map((s) => formatMinute(s.minute));
  expect(slots(1180)[0]).toBe("18:30"); // at 19:40, 18:30 – 20:00 is still on
  expect(slots(1200)[0]).toBe("19:00");
});

it("cancelDeadline is the cut-off before the start", () => {
  expect(cancelDeadline(at(1170), 24)).toEqual(at(1170, "2026-12-15"));
});
