"use server";

import { refresh } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { closure, user } from "@/db/schema";
import { clubInstant, weekdayOf } from "@/lib/dates";
import { deskSlots } from "@/lib/slots";
import { changeBooking, closeCourt, moveBooking, reserveCourt } from "./bookings";
import { getCurrentUser } from "./dal";
import { findPlayers, getClubSetup } from "./queries";

const DENIED = { error: "Only club staff can do this. Please sign in again." };
const INVALID = { error: "Something is missing. Check the form and try again." };
const NO_SLOT = { error: "This time doesn't fit the opening hours, or the game would be over already." };

async function getStaff() {
  const user = await getCurrentUser();
  return user && user.role !== "player" ? user : null;
}

const slotSchema = z.object({
  date: z.iso.date(),
  /** Minutes from the club day's midnight. */
  start: z.number().int(),
  length: z.number().int().min(15).max(600),
  courtId: z.uuid(),
});

/** Work out the times and the price here: never trust what the browser sends. */
async function findSlot({ date, start, length, courtId }: z.infer<typeof slotSchema>) {
  const { settings, courts, hours, bands } = await getClubSetup();
  const court = courts.find((c) => c.id === courtId);
  if (!court) return undefined;
  return deskSlots({
    date, length, court, bands, hours: hours[weekdayOf(date)] ?? null, step: settings.slotStepMinutes, now: new Date(),
  }).find((s) => s.minute === start);
}

const createSchema = slotSchema.extend({
  who: z.union([
    z.object({ playerId: z.string().min(1) }),
    z.object({ guestName: z.string().trim().min(1).max(80), guestPhone: z.string().trim().max(20) }),
  ]),
});

/** Book a court for a registered player or a walk-in guest. Staff have no limits. */
export async function createDeskBooking(input: z.input<typeof createSchema>): Promise<{ id: string } | { error: string }> {
  const staff = await getStaff();
  if (!staff) return DENIED;
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  const { who, ...wanted } = parsed.data;

  if ("playerId" in who) {
    const [player] = await db
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.id, who.playerId), eq(user.role, "player"), eq(user.isActive, true)));
    if (!player) return { error: "This player's account can't be used. Pick another." };
  }
  const slot = await findSlot(wanted);
  if (!slot) return NO_SLOT;
  const result = await reserveCourt(
    db,
    {
      courtId: wanted.courtId, startsAt: slot.startsAt, endsAt: slot.endsAt, price: slot.price, createdBy: staff.id,
      ...("playerId" in who ? who : { playerId: null, guestName: who.guestName, guestPhone: who.guestPhone || null }),
    },
    null,
  );
  refresh();
  return result;
}

const moveSchema = slotSchema.extend({ id: z.uuid(), keepPrice: z.boolean() });

export async function moveDeskBooking(input: z.input<typeof moveSchema>): Promise<{ error?: string }> {
  const staff = await getStaff();
  if (!staff) return DENIED;
  const parsed = moveSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  const { id, keepPrice, ...wanted } = parsed.data;
  const slot = await findSlot(wanted);
  if (!slot) return NO_SLOT;
  const result = await moveBooking(db, {
    id, keepPrice, actorId: staff.id, courtId: wanted.courtId, startsAt: slot.startsAt, endsAt: slot.endsAt, price: slot.price,
  });
  refresh();
  return result;
}

const changeSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("cancelled"), reason: z.string().trim().max(200) }),
  z.object({ type: z.literal("paid"), method: z.enum(["cash", "card", "transfer"]) }),
  z.object({ type: z.literal("unpaid") }),
  z.object({ type: z.literal("no_show") }),
  z.object({ type: z.literal("no_show_undone") }),
  z.object({ type: z.literal("notes"), notes: z.string().trim().max(1000) }),
]);
export type DeskChange = z.input<typeof changeSchema>;

/** Cancel, payment, no-show or notes. */
export async function changeDeskBooking(id: string, change: DeskChange): Promise<{ error?: string }> {
  const staff = await getStaff();
  if (!staff) return DENIED;
  const parsed = changeSchema.safeParse(change);
  if (!parsed.success || !z.uuid().safeParse(id).success) return INVALID;
  const result = await changeBooking(db, id, staff.id, parsed.data);
  refresh();
  return result;
}

const localTime = z.iso.datetime({ local: true, precision: -1 }); // "2026-12-16T19:30", from a datetime-local input
const closeSchema = z.object({
  courtId: z.uuid().nullable(),
  from: localTime,
  to: localTime,
  reason: z.string().trim().max(200),
  /** The bookings staff have seen and agreed to cancel. */
  cancelIds: z.array(z.uuid()),
});

/** Close a court or the whole club. `saved: false` lists the bookings in the way: show them and ask first. */
export async function addClosure(input: z.input<typeof closeSchema>) {
  const staff = await getStaff();
  if (!staff) return DENIED;
  const parsed = closeSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  const { from, to, ...closing } = parsed.data;
  const instant = (local: string) => {
    const [date, time] = local.split("T") as [string, string];
    const [h, m] = time.split(":").map(Number);
    return clubInstant(date, h! * 60 + m!);
  };
  const startsAt = instant(from);
  const endsAt = instant(to);
  if (endsAt <= startsAt) return { error: "The end must be after the start." };
  if (endsAt <= new Date()) return { error: "That time is already over." };
  if (+endsAt - +startsAt > 366 * 86_400_000) return { error: "A closure can't be longer than a year." };

  const result = await closeCourt(db, { ...closing, startsAt, endsAt, actorId: staff.id });
  refresh();
  return result;
}

export async function removeClosure(id: number): Promise<{ error?: string }> {
  if (!(await getStaff())) return DENIED;
  if (!z.number().int().safeParse(id).success) return INVALID;
  await db.delete(closure).where(eq(closure.id, id));
  refresh();
  return {};
}

export async function searchPlayers(q: string): Promise<{ id: string; name: string; phone: string | null }[]> {
  if (!(await getStaff())) return [];
  const parsed = z.string().trim().min(2).max(80).safeParse(q);
  return parsed.success ? findPlayers(parsed.data) : [];
}
