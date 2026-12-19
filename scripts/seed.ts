import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { createDb } from "../src/db/client";
import * as s from "../src/db/schema";
import { addDays, clubInstant, clubToday, weekdayOf } from "../src/lib/dates";
import { priceFor } from "../src/lib/pricing";

// Demo data only. Every account uses this password.
export const DEMO_PASSWORD = "padel-demo-123";

const players = [
  "Ali Raza", "Sara Khan", "Hamza Siddiqui", "Ayesha Malik",
  "Bilal Ahmed", "Zainab Hussain", "Omar Farooq", "Hira Shah",
];

const courts = [
  { name: "Court 1", kind: "indoor" as const, description: "Panoramic glass, indoor, LED lights", pricePerHour: 8000 },
  { name: "Court 2", kind: "indoor" as const, description: "Indoor, LED lights", pricePerHour: 8000 },
  { name: "Court 3", kind: "outdoor" as const, description: "Outdoor, floodlit", pricePerHour: 6000 },
  { name: "Court 4", kind: "outdoor" as const, description: "Outdoor, floodlit", pricePerHour: 6000 },
];

const H = (h: number, m = 0) => h * 60 + m;

// Days from today, court, start, length, player (index above) or a walk-in's name.
// Nobody goes over the limit of 3 upcoming bookings. Ali has one he can still cancel and, until it starts, one he can't.
const games: [day: number, court: number, start: number, length: number, who: number | string][] = [
  [-3, 0, H(19), 90, 0], [-1, 1, H(20), 90, 0], [-1, 0, H(18), 60, 1], [-1, 2, H(21), 120, 2], [-1, 3, H(24), 60, "Usman (walk-in)"],
  [0, 0, H(9), 90, 3], [0, 1, H(17, 30), 90, 4], [0, 0, H(19), 90, 1], [0, 1, H(20), 90, 5], [0, 2, H(21), 90, 0],
  [0, 3, H(19, 30), 120, "Corporate group"], [0, 0, H(22), 120, 2], [0, 3, H(24, 30), 90, 6],
  [1, 0, H(18), 90, 4], [1, 1, H(19), 60, 3], [1, 2, H(20), 120, 5], [1, 0, H(21), 90, 6],
  [2, 1, H(20), 90, 0], [2, 3, H(18, 30), 90, 1], [2, 0, H(8), 60, "Morning coaching"], [4, 0, H(17), 120, 2],
];

async function main() {
  const db = createDb();

  console.log("Clearing tables…");
  await db.execute(sql`TRUNCATE "booking_event", "booking", "closure", "price_band_court", "price_band", "opening_hours", "court",
    "club_settings", "session", "account", "verification", "user" RESTART IDENTITY CASCADE`);

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  async function createUser(u: { name: string; email: string; role: s.Role; phone?: string }) {
    const id = randomUUID();
    await db.insert(s.user).values({ id, emailVerified: true, ...u });
    await db.insert(s.account).values({ id: randomUUID(), accountId: id, providerId: "credential", userId: id, password: passwordHash });
    return id;
  }

  console.log("Seeding accounts…");
  await createUser({ name: "Club Admin", email: "admin@padel.test", role: "admin" });
  const deskId = await createUser({ name: "Front Desk", email: "desk@padel.test", role: "staff" });
  const playerIds: string[] = [];
  for (const [i, name] of players.entries()) {
    const email = name.toLowerCase().replace(" ", ".") + "@padel.test";
    playerIds.push(await createUser({ name, email, role: "player", phone: `0300 12345${String(i).padStart(2, "0")}` }));
  }

  console.log("Seeding club, courts, hours and prices…");
  await db.insert(s.clubSettings).values({
    id: 1,
    address: "Demo address: set it in Club settings",
    phone: "",
    whatsapp: "",
    email: "",
    about: "Four courts, open late every day. Book online or at the desk.",
  });

  const courtRows = await db
    .insert(s.court)
    .values(courts.map((c, i) => ({ ...c, sortOrder: i })))
    .returning({ id: s.court.id, kind: s.court.kind, pricePerHour: s.court.pricePerHour });

  // Every day 07:00 until 02:00 the next morning.
  await db.insert(s.openingHours).values(
    [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, openMinute: H(7), closeMinute: H(26) })),
  );

  const bands = await db
    .insert(s.priceBand)
    .values([
      { label: "Weekday evenings", weekdays: [1, 2, 3, 4, 5], startMinute: H(18), endMinute: H(26), sortOrder: 0 },
      { label: "Weekend", weekdays: [0, 6], startMinute: H(7), endMinute: H(26), sortOrder: 1 },
    ])
    .returning();
  const bandPrices = bands.flatMap((b) =>
    courtRows.map((c) => ({ bandId: b.id, courtId: c.id, pricePerHour: c.kind === "indoor" ? 10000 : 8000 })),
  );
  await db.insert(s.priceBandCourt).values(bandPrices);

  console.log("Seeding bookings…");
  const now = new Date();
  const pricedBands = bands.map((b) => ({
    ...b,
    prices: Object.fromEntries(bandPrices.filter((p) => p.bandId === b.id).map((p) => [p.courtId, p.pricePerHour])),
  }));
  const bookings = await db.insert(s.booking).values(
    games.map(([day, courtNo, start, length, who]) => {
      const date = addDays(clubToday(now), day);
      const court = courtRows[courtNo]!;
      const endsAt = clubInstant(date, start + length);
      const playerId = typeof who === "number" ? playerIds[who]! : null;
      return {
        courtId: court.id,
        playerId,
        guestName: typeof who === "string" ? who : null,
        createdBy: playerId ?? deskId,
        startsAt: clubInstant(date, start),
        endsAt,
        price: priceFor({ court, weekday: weekdayOf(date), start, length, bands: pricedBands }),
        ...(endsAt < now && { paymentStatus: "paid" as const, paymentMethod: "cash" as const, paidAt: endsAt }),
      };
    }),
  ).returning({ bookingId: s.booking.id, actorId: s.booking.createdBy });
  await db.insert(s.bookingEvent).values(bookings.map((b) => ({ ...b, type: "created" as const })));

  console.log(`✓ Seeded. Sign in with admin@padel.test, desk@padel.test or ali.raza@padel.test (password ${DEMO_PASSWORD})`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
