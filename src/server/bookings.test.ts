import { asc, eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { DB } from "@/db/client";
import { booking, bookingEvent, closure, court, user } from "@/db/schema";
import { cancelOwnBooking, changeBooking, closeCourt, moveBooking, reserveCourt, type BookingChange } from "./bookings";
import { createTestDb } from "./test-db";

const now = new Date("2026-12-16T08:00:00Z");
const hour = (n: number) => new Date(+now + n * 3_600_000);

let db: DB;
let courts: string[];

beforeAll(async () => {
  db = await createTestDb();
  await db.insert(user).values(["ali", "sara", "desk"].map((id) => ({ id, name: id, email: `${id}@padel.test` })));
  const rows = await db.insert(court).values([{ name: "1", pricePerHour: 1 }, { name: "2", pricePerHour: 1 }]).returning();
  courts = rows.map((c) => c.id);
}, 60_000);

beforeEach(async () => {
  await db.delete(booking);
  await db.delete(closure);
});

const reserve = (playerId: string, start: number, courtNo = 0, max: number | null = 3) =>
  reserveCourt(
    db,
    { courtId: courts[courtNo]!, playerId, createdBy: playerId, startsAt: hour(start), endsAt: hour(start + 1.5), price: 1 },
    max,
    now,
  );

it("lets exactly one of two players win the same court at the same moment", async () => {
  const results = await Promise.all([reserve("ali", 30), reserve("sara", 30.5)]);
  expect(results.filter((r) => "id" in r)).toHaveLength(1);
  expect(results).toContainEqual({ error: "Someone just booked this time. Pick another." });
  expect(await db.select().from(booking)).toHaveLength(1);
});

it("refuses two courts at once for a player, but not back-to-back games", async () => {
  expect(await reserve("ali", 30)).toHaveProperty("id");
  expect(await reserve("ali", 31, 1)).toEqual({ error: "You already have a court at that time." });
  expect(await reserve("ali", 31.5, 1)).toHaveProperty("id");
});

it("holds the limit when several requests arrive together; finished games don't count", async () => {
  await reserve("ali", -5);
  const results = await Promise.all([30, 34, 38, 42, 46].map((h) => reserve("ali", h)));
  expect(results.filter((r) => "id" in r)).toHaveLength(3);
});

it("doesn't limit staff", async () => {
  for (const h of [30, 34, 38, 42]) expect(await reserve("ali", h, 0, null)).toHaveProperty("id");
  expect(await reserve("ali", 30, 1, null)).toHaveProperty("id");
});

it("cancels only your own booking, only before the cut-off, and frees the court", async () => {
  const id = async (start: number) => ((await reserve("ali", start)) as { id: string }).id;
  const cancel = (bookingId: string, playerId = "ali") => cancelOwnBooking(db, { id: bookingId, playerId, cutoffHours: 24 }, now);

  const onTime = await id(24);
  expect(await cancel(onTime, "sara")).toBe(false);
  expect(await cancel(await id(23.5 - 1.5))).toBe(false); // starts in 22 h
  expect(await cancel(onTime)).toBe(true); // exactly 24 h before
  expect(await cancel(onTime)).toBe(false); // already cancelled
  expect(await reserve("sara", 24)).toHaveProperty("id");
});

describe("at the front desk", () => {
  const walkIn = async (start: number, courtNo = 0) => {
    const result = await reserveCourt(
      db,
      {
        courtId: courts[courtNo]!, playerId: null, guestName: "Usman", guestPhone: "0300 111", createdBy: "desk",
        startsAt: hour(start), endsAt: hour(start + 1.5), price: 100,
      },
      null,
      now,
    );
    return (result as { id: string }).id;
  };
  const change = (id: string, c: BookingChange) => changeBooking(db, id, "desk", c, now);
  const move = (id: string, start: number, courtNo = 0, keepPrice = false) =>
    moveBooking(
      db,
      { id, actorId: "desk", courtId: courts[courtNo]!, startsAt: hour(start), endsAt: hour(start + 1.5), price: 200, keepPrice },
      now,
    );
  const close = (courtNo: number | null, from: number, to: number, cancelIds: string[] = []) =>
    closeCourt(
      db,
      { courtId: courtNo === null ? null : courts[courtNo]!, startsAt: hour(from), endsAt: hour(to), reason: "Repairs", actorId: "desk", cancelIds },
      now,
    );
  const get = async (id: string) => (await db.select().from(booking).where(eq(booking.id, id)))[0]!;
  const history = async (id: string) =>
    (await db.select().from(bookingEvent).where(eq(bookingEvent.bookingId, id)).orderBy(asc(bookingEvent.id))).map((e) => e.type);

  it("moves a booking, but never onto another one, and keeps the history", async () => {
    const id = await walkIn(30);
    await walkIn(30, 1);
    expect(await move(id, 31, 1)).toEqual({ error: "Someone already has this court at that time. Pick another." });
    expect(await get(id)).toMatchObject({ courtId: courts[0], startsAt: hour(30), price: 100 });
    expect(await move(id, 31)).toEqual({}); // overlapping its own old time is fine
    expect(await get(id)).toMatchObject({ startsAt: hour(31), endsAt: hour(32.5), price: 200 });
    expect(await history(id)).toEqual(["created", "moved"]);
  });

  it("keeps the price of a moved booking when asked, or when it is already paid", async () => {
    const id = await walkIn(30);
    await move(id, 40, 0, true);
    expect((await get(id)).price).toBe(100);
    await change(id, { type: "paid", method: "cash" });
    await move(id, 50);
    expect((await get(id)).price).toBe(100);
  });

  it("marks paid once, and can undo it", async () => {
    const id = await walkIn(30);
    expect(await change(id, { type: "paid", method: "card" })).toEqual({});
    expect(await change(id, { type: "paid", method: "cash" })).toHaveProperty("error");
    expect(await get(id)).toMatchObject({ paymentStatus: "paid", paymentMethod: "card", paidAt: now });
    expect(await change(id, { type: "unpaid" })).toEqual({});
    expect(await get(id)).toMatchObject({ paymentStatus: "unpaid", paymentMethod: null, paidAt: null });
  });

  it("a no-show frees the court; undoing it fails once the court is given away or closed", async () => {
    expect(await change(await walkIn(5), { type: "no_show" })).toHaveProperty("error"); // hasn't started
    const id = await walkIn(-0.5);
    expect(await change(id, { type: "no_show" })).toEqual({});
    expect(await change(id, { type: "no_show_undone" })).toEqual({});
    await change(id, { type: "no_show" });

    const second = await walkIn(-0.5);
    expect(await change(id, { type: "no_show_undone" })).toEqual({ error: "The court was given to someone else at that time." });
    await change(second, { type: "cancelled", reason: "" });
    await close(0, 0, 1);
    expect(await change(id, { type: "no_show_undone" })).toEqual({ error: "The court is closed at that time now." });
    expect((await get(id)).status).toBe("no_show");
  });

  it("cancels with a reason, but not a game that is over or already cancelled", async () => {
    const id = await walkIn(5);
    expect(await change(id, { type: "cancelled", reason: "Rain" })).toEqual({});
    expect(await get(id)).toMatchObject({ status: "cancelled", cancelReason: "Rain" });
    expect(await change(id, { type: "cancelled", reason: "Again" })).toHaveProperty("error");
    expect(await move(id, 8)).toHaveProperty("error");
    expect(await change(await walkIn(-3), { type: "cancelled", reason: "" })).toHaveProperty("error");
  });

  it("asks before a closure cancels bookings, and asks again when a new one arrives meanwhile", async () => {
    const first = await walkIn(30);
    const otherCourt = await walkIn(30, 1);
    const asked = await close(0, 29, 40);
    expect(asked).toMatchObject({ saved: false, affected: [{ id: first, name: "Usman", phone: "0300 111" }] });

    const late = await walkIn(35);
    expect(await close(0, 29, 40, [first])).toMatchObject({ saved: false });
    expect(await db.select().from(closure)).toHaveLength(0);
    expect((await get(first)).status).toBe("booked");

    expect(await close(0, 29, 40, [first, late])).toMatchObject({ saved: true });
    expect(await get(first)).toMatchObject({ status: "cancelled", cancelReason: "Court closed: Repairs" });
    expect((await get(otherCourt)).status).toBe("booked");
    expect(await history(late)).toEqual(["created", "cancelled"]);
  });

  it("nobody can book or move into a closure, of the court or of the whole club", async () => {
    const id = await walkIn(50);
    await close(0, 30, 32);
    await close(null, 60, 62);
    const closed = { error: "The court is closed at that time. Pick another." };
    expect(await reserve("ali", 29)).toEqual(closed);
    expect(await reserve("ali", 61, 1)).toEqual(closed);
    expect(await move(id, 31)).toEqual(closed);
    expect(await reserve("ali", 29, 1)).toHaveProperty("id"); // the other court is open
    expect(await reserve("ali", 32)).toHaveProperty("id"); // right after the closure
  });

  it("a closure and a booking at the same moment never both win", async () => {
    const [closing, booked] = await Promise.all([close(0, 30, 32), reserve("ali", 30)]);
    expect([closing, booked].filter((r) => ("saved" in r ? r.saved : "id" in r))).toHaveLength(1);
  });
});
