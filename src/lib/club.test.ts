import { describe, expect, it } from "vitest";
import { formatMinute, formatMinute12, formatMoney } from "./club";
import { addDays, clubToday, weekdayOf } from "./dates";

describe("time formatting", () => {
  it("formats minutes from midnight, including past midnight", () => {
    expect(formatMinute(420)).toBe("07:00");
    expect(formatMinute(1170)).toBe("19:30");
    expect(formatMinute(1560)).toBe("02:00");
    expect(formatMinute12(420)).toBe("7 am");
    expect(formatMinute12(1170)).toBe("7:30 pm");
    expect(formatMinute12(1440)).toBe("12 am");
    expect(formatMinute12(720)).toBe("12 pm");
  });

  it("formats whole-rupee prices", () => {
    expect(formatMoney(8000)).toMatch(/8,000/);
    expect(formatMoney(8000)).not.toMatch(/\./);
  });
});

describe("club dates", () => {
  it("uses the club's time zone, not the device's", () => {
    // 20:00 UTC on 15 Dec is already 16 Dec 01:00 in Karachi (UTC+5).
    expect(clubToday(new Date("2026-12-15T20:00:00Z"))).toBe("2026-12-16");
    expect(clubToday(new Date("2026-12-15T18:59:00Z"))).toBe("2026-12-15");
  });

  it("does calendar math across month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
    expect(weekdayOf("2026-12-15")).toBe(2); // Tuesday
  });
});
