import { expect, it } from "vitest";
import { priceFor, type Band } from "./pricing";

const court = { id: "a", pricePerHour: 8000 };
const evening: Band = { weekdays: [1, 2, 3, 4, 5], startMinute: 1080, endMinute: 1560, prices: { a: 10000 } };
const price = (start: number, length: number, weekday = 3, bands = [evening]) => priceFor({ court, weekday, start, length, bands });

it("uses the base price outside every band", () => {
  expect(price(600, 90)).toBe(12000);
  expect(price(1200, 60, 6)).toBe(8000); // weekday band, on a Saturday
});

it("splits a game that spans two prices", () => {
  expect(price(1050, 90)).toBe(4000 + 10000); // 17:30 – 19:00, evening price from 18:00
});

it("keeps the evening price after midnight", () => {
  expect(price(1500, 60)).toBe(10000); // 01:00 on the same club day
});

it("gives the first band priority and ignores bands without this court", () => {
  const special = { ...evening, prices: { a: 5000 } };
  const otherCourt = { ...evening, prices: { b: 1 } };
  expect(price(1200, 60, 3, [special, evening])).toBe(5000);
  expect(price(1200, 60, 3, [otherCourt, evening])).toBe(10000);
});

it("rounds once, at the end", () => {
  expect(priceFor({ court: { id: "a", pricePerHour: 3333 }, weekday: 1, start: 0, length: 90, bands: [] })).toBe(5000);
});
