# Progress

Padel club booking app: one club, several courts, pay at the club, installable (PWA). Built on the ApptX stack.

## Plan

1. **Base** ✅: project, database, sign-in, layout, PWA, demo data
2. **Booking** ✅: free-slot engine (hours − bookings − closures − past, club time zone, unit-tested), booking grid
   (date, length and court in the URL), no double bookings, "My bookings" with cancel before the cut-off
3. **Front desk** ✅: day timeline per court, walk-ins, move/cancel, mark paid (cash/card/transfer) or no-show, court closures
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

## Phase 2: Booking (16 Dec 2026)

- **Booking page** `/book?date=&len=&court=&start=`: day strip, 60/90/120 minutes, grid of start times by court with prices,
  summary card with the cancel deadline. A shared link opens the same choice, scrolled into view.
- **Slot engine and pricing** (`src/lib/slots.ts`, `src/lib/pricing.ts`): opening hours past midnight, bookings, closures,
  past times, booking window, clock changes, games that span two prices.
- **Saving**: the server works out the slot and price again. The database refuses double bookings.
- **Limits**: players hold at most 3 upcoming bookings (new column `club_settings.max_upcoming_bookings`) and never two courts
  at once, even when requests arrive together. Staff and admins have no limits.
- **My bookings** `/bookings?tab=upcoming|past` and `/bookings/[id]`: cancel up to 24 hours before the start.
  Staff and admins see only their own bookings here until phase 3.
- Demo data now has 21 bookings around today.
- The three booking pages set `instant = false`, which stops a Next.js development warning. `/account` and the placeholder
  pages still log it: add the same line when each page is built.

**Checked:** type-check, lint, production build, 22 unit and database tests, 1 browser test (book from a link, reload, cancel).
In a real browser, on the development server: two players confirming the same court together (one wins, the other is told),
the limit of 3, opening another player's booking (not found), broken links, phone, tablet and desktop layouts.

**Not checked:** a real Postgres server (only the embedded PGlite), a screen reader, a real phone.

## Phase 3: Front desk (16 Dec 2026)

- **Day view** `/desk`: a column per court, bookings as blocks (unpaid, paid, no-show, closed). It follows the club day, so hours
  after midnight are included, and refreshes every minute. The day and the open panel are in the link.
- **Booking at the desk**: click a free time, then pick a registered player (search by name or phone) or a walk-in (the phone
  number is optional). Games that have already started can be booked.
- **Booking panel**, on the day view and at `/bookings/[id]`: move, cancel with a reason (the player sees it), paid by cash, card or
  transfer, no-show, undo for both, notes, history (new table `booking_event`).
- **Closures**: one court or the whole club. Bookings in the way are listed with phone numbers first, then cancelled together with
  the closure. A booking that arrives in between makes the app ask again. Staff must call the players until phase 5 adds emails.
- **All bookings** `/bookings` for staff and admins: filters in the link (name or phone, dates, court, status, payment), 25 a page,
  starting today unless another date is chosen.
- Migration `0003` adds the history table, starts a history for existing bookings and turns the old "completed" into "booked".

**Checked:** type-check, lint, production build, 37 unit and database tests, 3 browser tests. In a real browser, on the development
server: two desks marking the same booking paid (the second is told), a no-show rebooked and then undone (refused), an online booking
appearing on the desk within a minute, broken links, phone, tablet and desktop layouts.

**Not checked:** a real Postgres server. The embedded database runs one transaction at a time, so the locks that stop a court being
booked and closed at the same moment have not been tested under real load. Also not checked: a screen reader, a real phone.

## New look, dark mode and landing page (19 Dec 2026)

- **Look:** colours, fonts and shapes from the reference design the user supplied: navy, electric lime, sky, orange;
  condensed uppercase headings (Barlow Condensed) and Inter for text. Applied through the theme, so every screen changed;
  screen layouts are the same as before.
- **Theme switch:** light / dark / system (follows the device), in the app's top bar, the sign-in pages and the landing
  header (not on phones there: no room). Saved in the browser, not the link (a personal preference). No flash on load.
  SweetAlert2, react-select and toasts follow it.
- **Landing page `/`:** sticky header with section links, hero, today's hours, courts, price bands, opening hours with
  the "late games" note, contact and directions, "Ready to hit the court?" banner. All numbers come from the database;
  the reference's made-up address, phone and claims were left out. Contact rows only show when filled in.
- `formatWeekdays()` in `src/lib/club.ts` ("Mon–Fri"), unit-tested.

**Checked:** type-check, lint, production build, 38 unit and database tests. In Chrome on the development server: landing,
sign-in, booking, front desk and bookings pages in light and dark, desktop and phone width, "system" following a dark
device, no console errors, no horizontal overflow.

**Not checked:** the Playwright e2e suite (its browser isn't downloaded on this machine), a screen reader. The app icons
still use the old blue and lime.

