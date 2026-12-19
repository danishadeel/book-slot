// The front-desk actions with a fake signed-in user, on an in-memory database.
import { beforeAll, beforeEach, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";
import { booking, clubSettings, court, openingHours, user } from "@/db/schema";
import { addDays, clubInstant, clubToday } from "@/lib/dates";
import { createTestDb } from "./test-db";

const mocks = vi.hoisted(() => ({ db: undefined as unknown, me: null as { id: string; role: string } | null }));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("./dal", () => ({ getCurrentUser: async () => mocks.me }));
vi.mock("@/db", () => ({ get db() { return mocks.db; } }));

import * as actions from "./desk-actions";

let db: DB;
let courtId: string;
const date = addDays(clubToday(), 40); // beyond the players' booking window
const slot = () => ({ date, start: 1170, length: 90, courtId });

beforeAll(async () => {
  mocks.db = db = await createTestDb();
  await db.insert(user).values([
    { id: "desk", name: "Desk", email: "desk@padel.test", role: "staff" },
    { id: "ali", name: "Ali Raza", email: "ali@padel.test", phone: "0300 1234500" },
    { id: "off", name: "Ali Blocked", email: "off@padel.test", isActive: false },
  ]);
  await db.insert(clubSettings).values({ id: 1 });
  await db.insert(openingHours).values([0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, openMinute: 420, closeMinute: 1560 })));
  courtId = (await db.insert(court).values({ name: "Court 1", pricePerHour: 8000 }).returning())[0]!.id;
}, 60_000);

beforeEach(async () => {
  await db.delete(booking);
  mocks.me = { id: "desk", role: "staff" };
});

it("refuses every action to players and to signed-out visitors", async () => {
  const valid = {
    createDeskBooking: () => actions.createDeskBooking({ ...slot(), who: { playerId: "ali" } }),
    moveDeskBooking: () => actions.moveDeskBooking({ ...slot(), id: crypto.randomUUID(), keepPrice: false }),
    changeDeskBooking: () => actions.changeDeskBooking(crypto.randomUUID(), { type: "unpaid" }),
    addClosure: () => actions.addClosure({ courtId, from: `${date}T10:00`, to: `${date}T11:00`, reason: "", cancelIds: [] }),
    removeClosure: () => actions.removeClosure(1),
    searchPlayers: () => actions.searchPlayers("ali"),
  };
  expect(Object.keys(valid).sort()).toEqual(Object.keys(actions).sort()); // a new action must be added here
  for (const me of [null, { id: "ali", role: "player" }]) {
    mocks.me = me;
    for (const [name, call] of Object.entries(valid)) {
      const refused = name === "searchPlayers" ? [] : { error: expect.stringContaining("Only club staff") };
      expect(await call(), name).toEqual(refused);
    }
  }
});

it("books for a player or a walk-in, with the times and the price worked out on the server", async () => {
  expect(await actions.createDeskBooking({ ...slot(), who: { playerId: "ali" } })).toHaveProperty("id");
  expect(await actions.createDeskBooking({ ...slot(), start: 1500, length: 60, who: { guestName: " Usman ", guestPhone: "" } })).toHaveProperty("id");
  const rows = await db.select().from(booking).orderBy(booking.startsAt);
  expect(rows).toMatchObject([
    { playerId: "ali", startsAt: clubInstant(date, 1170), endsAt: clubInstant(date, 1260), price: 12000, createdBy: "desk" },
    { playerId: null, guestName: "Usman", guestPhone: null, startsAt: clubInstant(date, 1500), price: 8000 },
  ]);
});

it("refuses bad input: outside the hours, over already, blocked player, no name", async () => {
  const book = (over: object) => actions.createDeskBooking({ ...slot(), who: { playerId: "ali" }, ...over });
  expect(await book({ start: 1500 })).toHaveProperty("error"); // 1 am + 90 min is past closing time
  expect(await book({ start: 1175 })).toHaveProperty("error"); // not a start time
  expect(await book({ date: addDays(clubToday(), -2) })).toHaveProperty("error");
  expect(await book({ who: { playerId: "off" } })).toHaveProperty("error");
  expect(await book({ who: { playerId: "desk" } })).toHaveProperty("error");
  expect(await book({ who: { guestName: "  ", guestPhone: "" } })).toHaveProperty("error");
  expect(await db.select().from(booking)).toHaveLength(0);
});

it("finds active players by name or phone, however the number is typed", async () => {
  const names = async (q: string) => (await actions.searchPlayers(q)).map((p) => p.name);
  for (const q of ["ali", "03001234", "0300 123", "+92 300 1234500"]) expect(await names(q), q).toEqual(["Ali Raza"]);
  expect(await names("%%")).toEqual([]);
  expect(await names("a")).toEqual([]); // too short
});
