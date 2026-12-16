# Padel club booking

One padel club, several courts. Players book courts online and pay at the club; front-desk staff and admins run the day.

Next.js 16 (App Router, Cache Components) · TypeScript · Bootstrap 5.3 · react-select · SweetAlert2 · react-hot-toast · Drizzle ORM · Better Auth · PWA

## Getting started

```bash
npm install
cp .env.example .env.local     # then set BETTER_AUTH_SECRET (and the club name)
npm run db:reset               # create tables + demo data
npm run dev                    # http://localhost:3130
```

With no `DATABASE_URL`, the app uses **embedded PGlite** (real Postgres in WASM) stored in `./.data/pglite`, so there's nothing to install.
PGlite allows **one process at a time**: stop `npm run dev` before running `db:migrate` / `db:seed`.
In production, set `DATABASE_URL` to a Postgres server (Supabase, Neon…).

Demo accounts (password `padel-demo-123`, one-click buttons on the login page in development):

| Role | Email | Can |
|---|---|---|
| Player | ali.raza@padel.test (and 7 more players) | book courts, see and cancel own bookings |
| Front desk | desk@padel.test | book walk-ins, move/cancel, mark paid or no-show, block courts |
| Admin | admin@padel.test | everything, plus courts, hours, prices, staff and settings |

## Settings

| Where | What |
|---|---|
| `.env.local` | `NEXT_PUBLIC_CLUB_NAME`, `NEXT_PUBLIC_CLUB_TZ` (default `Asia/Karachi`), `NEXT_PUBLIC_CURRENCY` (default `PKR`) |
| Database (`club_settings`, admin screen in phase 4) | contact details, cancellation cut-off (24 h), booking window (14 days), upcoming bookings per player (3), start-time step (30 min), booking lengths (60/90/120) |

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Dev server on port 3130 |
| `npm run dev:lan` | Same, reachable from a phone on the same Wi-Fi |
| `npm test` | Vitest: unit tests, plus booking rules on an in-memory database |
| `npm run test:e2e` | Browser test on its own port and database. `PW_CHANNEL=msedge` uses installed Edge; else run `npx playwright install chromium` first |
| `npm run db:generate` | Create a SQL migration from `src/db/schema.ts` changes |
| `npm run db:migrate` | Apply migrations (PGlite or `DATABASE_URL`) |
| `npm run db:seed` | Wipe and reseed demo data |
| `node scripts/make-icons.mjs` | Rebuild the favicon and app icons |

## How the data fits together

- **Courts** have a base price per hour. **Price bands** (e.g. "Weekday evenings", "Weekend") set other prices per court for given days and times.
- **Opening hours** are per weekday, in minutes from midnight. Closing can run past midnight (1560 = 02:00 the next morning).
- **Closures** block one court, or the whole club, for a time range.
- **Bookings** belong to a player account or a walk-in guest (name and phone). The price is fixed when booking.
  Postgres refuses two overlapping active bookings on one court (`EXCLUDE USING gist`, `drizzle/0001_booking_no_overlap.sql`),
  even when two people press "Book" at the same moment.

## Layout

```
src/
  app/(auth)/       login, register
  app/(app)/        signed-in pages (book, bookings, desk, dashboard, courts, prices, players, staff, settings, account)
  app/page.tsx      public club page
  components/       UI (Bootstrap + CSS modules)
  db/               Drizzle schema + client (PGlite / postgres-js)
  lib/              auth config, club settings, dates, nav, free-slot engine, pricing
  server/           DAL (session/roles), queries, actions, booking writes
  proxy.ts          sends signed-out visitors to /login
public/sw.js        service worker (installable app + offline page)
scripts/            migrate, seed, icons, dev:lan
tests/e2e/          Playwright browser tests
drizzle/            SQL migrations
```
