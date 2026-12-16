# Progress

Padel club booking app: one club, several courts, pay at the club, installable (PWA). Built on the ApptX stack.

## Plan

1. **Base** ✅: project, database, sign-in, layout, PWA, demo data
2. **Booking**: free-slot engine (hours − bookings − closures − past, club time zone, unit-tested), booking grid
   (date, length and court in the URL), no double bookings, "My bookings" with cancel before the cut-off
3. **Front desk**: day timeline per court, walk-ins, move/cancel, mark paid (cash/card/transfer) or no-show, court closures
4. **Admin**: courts, opening hours, prices and price bands, club settings, staff accounts, players list
5. **Notifications and reports**: booking/cancellation emails, 24 h reminder, in-app notifications; dashboard
6. **Public page and polish**: full club home page, account editing, accessibility audit, end-to-end tests

Not in this build: online payment, "find players / open matches", WhatsApp messages.

## Phase 1: Base (15 Dec 2026)

- Next.js 16.5.1 with Cache Components and Partial Prefetching (the new defaults). Signed-in pages read the session
  inside `<Suspense>` and set `instant = false`, like ApptX.
- Database: Drizzle schema for users (player/staff/admin), club settings, courts, opening hours, price bands, closures, bookings.
  Custom migration adds the no-overlap constraint and range/price checks.
- Sign-in and sign-up with Better Auth (email + password, mobile number required at sign-up). Roles can't be chosen at
  sign-up; switched-off accounts can't sign in and lose access at once.
- Layout: navy sidebar on desktop; bottom tab bar on phones (with "More" for staff/admin). Each role starts on its own page
  and is sent back there from pages it can't open.
- PWA: manifest, service worker (never stores signed-in pages), offline page, icons (favicon.ico, icon.svg, apple-icon,
  192, 512, maskable).
- Public club page with live courts, prices and opening hours.
- Demo data: 4 courts (2 indoor at Rs 8,000/h, 2 outdoor at Rs 6,000/h), open 7 am – 2 am daily, higher prices on weekday
  evenings and weekends. These are made-up demo numbers.
- Pages for later phases show a "Coming in phase N" card.

**Checked:** type-check, lint, production build, 4 unit tests; sign-in as each role in a real browser; role redirects;
signed-out redirects to /login with `?next=`; desktop and phone layouts without overflow.
