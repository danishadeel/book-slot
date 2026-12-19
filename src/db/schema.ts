import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

// ---------- Auth (Better Auth core tables + app fields) ----------

export const roleEnum = pgEnum("role", ["player", "staff", "admin"]);
export type Role = (typeof roleEnum.enumValues)[number];

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: roleEnum("role").notNull().default("player"),
  phone: text("phone"),
  /** Staff/admin accounts can be switched off by an admin; players can be blocked. */
  isActive: boolean("is_active").notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

// ---------- Club ----------

/** One row (id = 1): contact details and booking rules the admin can change. */
export const clubSettings = pgTable("club_settings", {
  id: smallint("id").primaryKey().default(1),
  address: text("address").notNull().default(""),
  phone: text("phone").notNull().default(""),
  whatsapp: text("whatsapp").notNull().default(""),
  email: text("email").notNull().default(""),
  about: text("about").notNull().default(""),
  /** Players can cancel up to this many hours before the start. */
  cancelCutoffHours: smallint("cancel_cutoff_hours").notNull().default(24),
  /** Players can book up to this many days ahead (today counts as day 0). */
  bookingWindowDays: smallint("booking_window_days").notNull().default(14),
  /** A player can hold at most this many bookings that haven't ended yet. Staff and admins have no limit. */
  maxUpcomingBookings: smallint("max_upcoming_bookings").notNull().default(3),
  /** Bookings start on this grid, e.g. every 30 minutes. */
  slotStepMinutes: smallint("slot_step_minutes").notNull().default(30),
  /** Lengths a player can choose, in minutes. */
  durations: smallint("durations").array().notNull().default([60, 90, 120]),
  defaultDuration: smallint("default_duration").notNull().default(90),
  updatedAt: updatedAt(),
});

export const courtKindEnum = pgEnum("court_kind", ["indoor", "outdoor"]);
export type CourtKind = (typeof courtKindEnum.enumValues)[number];

export const court = pgTable("court", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  kind: courtKindEnum("kind").notNull().default("indoor"),
  description: text("description").notNull().default(""),
  photo: text("photo"),
  /** Base price for 60 minutes, in whole currency units (e.g. PKR). Price bands can override it. */
  pricePerHour: integer("price_per_hour").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: smallint("sort_order").notNull().default(0),
  createdAt: createdAt(),
});

/**
 * Club opening hours per weekday (0 = Sunday … 6 = Saturday), as minutes from that day's midnight.
 * close_minute may go past 1440: 1560 means the club closes at 02:00 the next morning.
 */
export const openingHours = pgTable("opening_hours", {
  weekday: smallint("weekday").primaryKey(),
  isClosed: boolean("is_closed").notNull().default(false),
  openMinute: smallint("open_minute").notNull(),
  closeMinute: smallint("close_minute").notNull(),
});

/** A named time band (e.g. "Peak") with its own per-court prices. Times as in opening_hours. */
export const priceBand = pgTable("price_band", {
  id: serial("id").primaryKey(),
  label: text("label").notNull(),
  weekdays: smallint("weekdays").array().notNull(),
  startMinute: smallint("start_minute").notNull(),
  endMinute: smallint("end_minute").notNull(),
  sortOrder: smallint("sort_order").notNull().default(0),
});

export const priceBandCourt = pgTable(
  "price_band_court",
  {
    bandId: integer("band_id")
      .notNull()
      .references(() => priceBand.id, { onDelete: "cascade" }),
    courtId: uuid("court_id")
      .notNull()
      .references(() => court.id, { onDelete: "cascade" }),
    pricePerHour: integer("price_per_hour").notNull(),
  },
  (t) => [primaryKey({ columns: [t.bandId, t.courtId] })],
);

/** A court (or the whole club when court_id is null) is unavailable: maintenance, events, holidays. */
export const closure = pgTable(
  "closure",
  {
    id: serial("id").primaryKey(),
    courtId: uuid("court_id").references(() => court.id, { onDelete: "cascade" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    reason: text("reason").notNull().default(""),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("closure_time_idx").on(t.startsAt)],
);

// ---------- Bookings ----------

// "completed" is never stored: a booked game that is over counts as played, unless staff mark it as a no-show.
export const bookingStatusEnum = pgEnum("booking_status", ["booked", "completed", "cancelled", "no_show"]);
export type BookingStatus = (typeof bookingStatusEnum.enumValues)[number];

export const paymentStatusEnum = pgEnum("payment_status", ["unpaid", "paid"]);
export const paymentMethodEnum = pgEnum("payment_method", ["cash", "card", "transfer"]);
export type PaymentMethod = (typeof paymentMethodEnum.enumValues)[number];

// Double booking is prevented by an EXCLUDE constraint added in a custom migration
// (drizzle/0001_booking_no_overlap.sql): Drizzle can't express it in the schema.
export const booking = pgTable(
  "booking",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    courtId: uuid("court_id")
      .notNull()
      .references(() => court.id, { onDelete: "restrict" }),
    /** The player's account. Null for walk-ins booked by staff (then guest_name is set). */
    playerId: text("player_id").references(() => user.id, { onDelete: "set null" }),
    guestName: text("guest_name"),
    guestPhone: text("guest_phone"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    status: bookingStatusEnum("status").notNull().default("booked"),
    /** Price fixed at booking time, in whole currency units. */
    price: integer("price").notNull(),
    paymentStatus: paymentStatusEnum("payment_status").notNull().default("unpaid"),
    paymentMethod: paymentMethodEnum("payment_method"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    notes: text("notes").notNull().default(""),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    cancelReason: text("cancel_reason"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("booking_court_time_idx").on(t.courtId, t.startsAt),
    index("booking_player_idx").on(t.playerId, t.startsAt),
    index("booking_time_idx").on(t.startsAt),
  ],
);

export const bookingEventEnum = pgEnum("booking_event_type", [
  "created", "moved", "cancelled", "paid", "unpaid", "no_show", "no_show_undone", "notes",
]);

/** History of a booking: who did what, and when. `detail` is ready to read, e.g. the cancel reason. */
export const bookingEvent = pgTable(
  "booking_event",
  {
    id: serial("id").primaryKey(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => booking.id, { onDelete: "cascade" }),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    type: bookingEventEnum("type").notNull(),
    detail: text("detail").notNull().default(""),
    createdAt: createdAt(),
  },
  (t) => [index("booking_event_booking_idx").on(t.bookingId)],
);
