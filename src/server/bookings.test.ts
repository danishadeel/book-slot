// Runs on an in-memory Postgres (PGlite) with the real migrations, so the real constraint is tested.
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, beforeEach, expect, it } from "vitest";
import type { DB } from "@/db/client";
import { booking, court, user } from "@/db/schema";
import { cancelOwnBooking, reserveCourt } from "./bookings";

const now = new Date("2026-12-16T08:00:00Z");
const hour = (n: number) => new Date(+now + n * 3_600_000);

let db: DB;
let courts: string[];

beforeAll(async () => {
  const pg = drizzle(new PGlite({ extensions: { btree_gist } }));
  await migrate(pg, { migrationsFolder: "./drizzle" });
  db = pg as unknown as DB;
  await db.insert(user).values(["ali", "sara"].map((id) => ({ id, name: id, email: `${id}@padel.test` })));
  const rows = await db.insert(court).values([{ name: "1", pricePerHour: 1 }, { name: "2", pricePerHour: 1 }]).returning();
  courts = rows.map((c) => c.id);
}, 60_000);

beforeEach(async () => void (await db.delete(booking)));

const reserve = (playerId: string, start: number, courtNo = 0, max: number | null = 3) =>
  reserveCourt(db, { courtId: courts[courtNo]!, playerId, startsAt: hour(start), endsAt: hour(start + 1.5), price: 1 }, max, now);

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
