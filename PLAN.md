# Padel club booking: build plan

One padel club with several courts. Players book courts online and **pay at the club**. Front-desk staff and admins run the day.
The app is installable on phones (PWA). It is built on the same stack and patterns as ApptX (`A:\Projets\appt`).

Status of each phase is in [PROGRESS.md](PROGRESS.md). Setup and scripts are in [README.md](README.md).

## Decisions (agreed 15 Dec 2026)

| Topic | Decision |
|---|---|
| Scope | **One club** (not multi-club SaaS, not a marketplace) |
| Payment | **Pay at the club.** No online payment. Staff mark bookings paid (cash, card or transfer). |
| PWA | **Yes**: manifest, service worker, offline page, icons (done in phase 1) |
| Roles | **Player** (books for themselves), **Staff** (front desk), **Admin** (everything + settings) |
| Stack | Next.js 16 App Router + TypeScript, Bootstrap 5.3 (+ react-bootstrap), react-select for every select, SweetAlert2 for confirms/important alerts, react-hot-toast for quick messages, Drizzle ORM, Better Auth, PGlite in dev / Postgres in production, lucide-react icons |
| Not in this build | Online payment, "find players / open matches", WhatsApp messages (can be added later) |

**Still to confirm with the user** (placeholders in `.env.local`):
- Club name: `NEXT_PUBLIC_CLUB_NAME="Padel Club"`
- Time zone and currency: `Asia/Karachi`, `PKR`

## Rules to keep (from the user's defaults)

- Never use the browser's `alert()` / `confirm()`: use SweetAlert2 or react-hot-toast.
- Use react-select for every dropdown, including multi-selects and searchable lists.
- **Deep links:** app state that matters goes in the URL (date, length, court, tab, filters, selected booking).
  Reloading or sharing the link must open the same view.
- Show a plan and get approval before big builds.
- Don't commit or push unless asked. Don't invent APIs, versions or facts: check `node_modules/next/dist/docs/` and the code first.

## Phases

### 1. Base ✅ (15 Dec 2026)
Project, database schema, sign-in/sign-up, roles, app layout (sidebar on desktop, bottom tab bar on phones),
PWA, public club page, demo data. See PROGRESS.md.

### 2. Booking (players) ✅ (16 Dec 2026)
- **Slot engine** `src/lib/slots.ts` (pure functions, unit-tested, like ApptX's):
  - Start times every `slot_step_minutes` (30) from opening to closing, for each length in `durations` (60/90/120).
  - A slot must end by closing time. Opening hours can run past midnight (minutes > 1440).
  - Remove: existing active bookings (not cancelled / no-show), closures (one court or whole club), times already past,
    dates beyond `booking_window_days`.
  - All in the club time zone (`NEXT_PUBLIC_CLUB_TZ`), DST-safe via `@date-fns/tz`.
- **Pricing** `src/lib/pricing.ts`: each minute uses the price band covering that time for that court
  (band order = priority), else the court's base price. Summed, then rounded once. Unit-tested.
- **Club day:** times after midnight belong to the day the club opened. 1 am on the 17th is on the 16th's grid, at its prices.
- **Booking page** `/book?date=2026-12-16&len=90&court=<id>&start=19:30`:
  - Date strip (today … booking window), length chips, grid of courts × start times showing free/taken and the price.
  - Pick a cell → summary card (court, date, time, length, price, "Pay at the club") → Confirm.
  - Every choice is in the URL.
- **Server action** `createBooking`: re-check the slot and the price on the server (never trust the client), insert.
  Catch SQLSTATE `23P01` (overlap constraint) → "Someone just booked this time. Pick another."
- The grid is server-rendered from the URL (`getBookingDay` in `src/server/queries.ts`); there is no slots API.
- **My bookings** `/bookings` (players): upcoming and past tabs (`?tab=`), booking page `/bookings/[id]`,
  cancel with SweetAlert2 confirm, allowed until `cancel_cutoff_hours` before the start.
- **Limits** (agreed 16 Dec 2026): a player can hold at most 3 upcoming bookings (`club_settings.max_upcoming_bookings`)
  and never two courts at the same time. Staff and admins have no limits.
- Seed: demo bookings around today so the grid and desk aren't empty.
- Tests: unit (slots, pricing, cut-off), in-memory database (double-booking race, limits, cancel), e2e (book, cancel).

### 3. Front desk (staff + admin) ✅ (16 Dec 2026)
- `/desk?date=&booking=|court=&start=|closure=|close=1` day timeline, refreshed every minute: one column per court, rows every 30 min, bookings as blocks (colour by status/payment).
- Click an empty cell → book for a **registered player** (react-select search by name/phone) or a **walk-in guest** (name + phone).
  Staff can book games that have started (not ones that are over), past the booking window, and without limits.
- Booking side panel (also at `/bookings/[id]`): move (time/court, re-check), cancel (with reason),
  mark paid (cash/card/transfer) or no-show and undo either, notes.
- **Agreed 16 Dec 2026:** a moved booking gets the new time's price, or keeps the old one if staff choose so;
  a paid booking always keeps its price. There is no "completed" button: a booked game that is over counts as played
  unless it is marked as a no-show (`completed` is never stored). Refunds are not recorded, only a reminder is shown.
- **Closures:** block a court or the whole club for a time range (maintenance, events). If it overlaps bookings, ask first,
  then cancel them in the same transaction (like ApptX time off).
- **History:** `booking_event` table (created, moved, cancelled, paid, no-show, notes), shown on the booking.
- `/bookings` for staff: all bookings, filters in the URL (date range, court, status, paid/unpaid, search).

### 4. Admin
- Switching a court off: `/desk` only shows active courts, so first decide what happens to its upcoming bookings.
- `/courts`: add/edit courts (name, indoor/outdoor, description, photo, base price), switch off/on, reorder.
  Opening hours per weekday (closed / open–close, closing past midnight allowed).
- `/prices`: price bands (label, weekdays, start–end) with a price per court; preview of a week's prices.
- `/settings`: address, phone, WhatsApp, email, about text, cancellation cut-off, booking window, start-time step,
  allowed lengths, default length.
- `/staff`: add staff/admin accounts, switch off (sign them out at once), reset password.
- `/players`: list with search, phone, booking count, no-shows; block/unblock; open a player's bookings.

### 5. Notifications and reports
- Emails (Resend when `RESEND_API_KEY` is set; otherwise stored and readable at `/dev/mailbox` in development):
  booking confirmed, moved, cancelled (by club or by player), 24 h reminder (cron endpoint with `CRON_SECRET`).
- In-app notification bell.
- `/dashboard` (admin): court usage % by day/court/hour, takings (paid vs unpaid, by method), no-shows, busiest times.

### 6. Public page and polish
- Full public club page: hero, courts with photos, prices, opening hours, map/contact, "Book a court".
- `/account`: edit name/phone, change password, forgot-password flow.
- Accessibility audit (axe, WCAG 2.1 AA), Playwright e2e suite, README/PROGRESS update, deploy notes.

## How things are built (conventions)

- **Cache Components is on** (`cacheComponents` + `partialPrefetching` in `next.config.ts`). Anything that reads the session,
  cookies, search params or uncached data must sit inside `<Suspense>`. Signed-in layout sets `export const instant = false`,
  and every signed-in page needs its own too: the layout's doesn't cover the pages under it.
  Public pages that read the database call `await connection()` inside a Suspense boundary.
- **Auth:** `src/server/dal.ts` `requireUser(...roles)` on every signed-in page and server action. It reads role and
  active status from the database, not the cookie cache. `src/proxy.ts` is only an optimistic cookie check.
- **Locks:** booking writes live in `src/server/bookings.ts` and always lock the court before the booking. Bookings share
  the court's lock, a closure takes it alone. Keep that order in new code. Every change adds a `booking_event` row.
- **Desk actions** live in `src/server/desk-actions.ts`. `desk-actions.test.ts` fails if a new one isn't in its
  "refused to players" list.
- **Selects and confirms:** `src/components/ui/Select.tsx` (react-select) and `src/lib/confirm.ts` (SweetAlert2).
- **Money:** whole currency units (integers). Format with `formatMoney()` in `src/lib/club.ts`.
- **Times:** opening hours and price bands are minutes from midnight (`1560` = 02:00 next day). Dates are `yyyy-MM-dd`
  strings in the club time zone (`src/lib/dates.ts`). Booking times are `timestamptz`.
- **Database changes:** edit `src/db/schema.ts`, run `npm run db:generate`, write constraints Drizzle can't express as a
  custom migration (`npx drizzle-kit generate --custom --name=...`), then `npm run db:migrate`.
- **Theme:** `src/styles/theme.scss`, light and dark (`data-bs-theme` on `<html>`, chosen in `ThemeToggle`, saved in
  localStorage, set before paint by `THEME_SCRIPT` in `src/lib/theme.ts`). Navy `#0a1b2e`, court blue `#0369a1` for
  text/buttons, electric lime `#bfff00` and orange `#ff6b00` for fills only (never as text on white), sky `#38bdf8`.
  Headings: Barlow Condensed (`.font-display`, `.page-title`); body: Inter. Use `var(--pc-ink)` for text and
  `var(--pc-surface)` for cards/inputs, never `#fff` or `var(--pc-navy)` as text, or dark mode breaks.

## Gotchas

- Vitest fails with "failed to find the current suite" when the terminal is in `a:\` (lower case). Use `cd A:\Projets\book-slot`.
- PGlite allows **one process**: stop `npm run dev` before `db:migrate` / `db:seed`.
- Running a test server on another port: set `BETTER_AUTH_URL` to that port, or sign-in fails with `INVALID_ORIGIN`.
- Demo login buttons only show in development (or with `SHOW_DEMO_LOGINS=true` at build time).
- `.env.local` holds `BETTER_AUTH_SECRET`: never commit it.
