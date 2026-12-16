import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { clubSettings, court, openingHours, priceBand, priceBandCourt } from "@/db/schema";

export async function getClubSettings() {
  const [row] = await db.select().from(clubSettings).where(eq(clubSettings.id, 1));
  if (!row) throw new Error("Club settings are missing. Run `npm run db:seed`.");
  return row;
}

export async function getCourts({ activeOnly = true } = {}) {
  const rows = await db.select().from(court).orderBy(asc(court.sortOrder), asc(court.name));
  return activeOnly ? rows.filter((c) => c.isActive) : rows;
}

/** Opening hours indexed by weekday (0 = Sunday). A missing day counts as closed. */
export async function getOpeningHours() {
  const rows = await db.select().from(openingHours);
  return Array.from({ length: 7 }, (_, weekday) => rows.find((r) => r.weekday === weekday) ?? null);
}

export async function getPriceBands() {
  const bands = await db.select().from(priceBand).orderBy(asc(priceBand.sortOrder), asc(priceBand.id));
  const prices = await db.select().from(priceBandCourt);
  return bands.map((b) => ({
    ...b,
    prices: Object.fromEntries(prices.filter((p) => p.bandId === b.id).map((p) => [p.courtId, p.pricePerHour])),
  }));
}
