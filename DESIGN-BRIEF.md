# Design brief: padel club booking app

You are designing this app's visual design and UI **from scratch**. This file tells you what the product is,
who uses it and what every screen must do. It deliberately says nothing about colours, fonts, style or the
current look: those decisions are yours. Don't copy the existing styles in `src/styles/`.

## The product

A web app for **one padel club** with several courts (not a marketplace, not multi-club).
Players book a court online and **pay at the club** (no online payment). Front-desk staff and admins run the day:
walk-ins, payments, no-shows, closures. The app is installable on phones (PWA) and works on phone, tablet and desktop.

- Club name: placeholder "Padel Club" (set by env var, may change; design must not depend on it).
- Currency: PKR, whole numbers (e.g. "Rs 8,000"). Time zone: Asia/Karachi.
- Demo data: 4 courts (2 indoor, 2 outdoor), open 7 am to 2 am, prices higher on weekday evenings and weekends.
- Hours can run past midnight: 1 am on the 17th belongs to the 16th's "club day".

## Users and their start page

| Role | Who | Starts on | Main menu |
|---|---|---|---|
| Player | Books for themselves, mostly on a phone | Book a court | Book a court, My bookings, My account |
| Staff | Front desk, mostly on a desktop or tablet, all day | Front desk | Front desk, Bookings, Players, My account |
| Admin | Owner/manager | Front desk | Front desk, Bookings, Dashboard, Courts & hours, Prices, Players, Staff, Club settings, My account |

Signed-out visitors see the public club page, sign-in and sign-up.

## Screens

Status: ✅ built (redesign it), 🔜 planned (design it so it can be built later).

### Public
- **Club home** `/` ✅ (fuller version 🔜): club name, about, courts (indoor/outdoor, later with photos), prices,
  opening hours, address/phone/WhatsApp/map, a clear "Book a court" call to action.
- **Sign in** `/login` ✅: email + password. In development, one-tap demo logins per role.
- **Sign up** `/register` ✅: name, email, mobile number (required), password. Players only.
- **Offline** `/offline` ✅: shown by the PWA when there is no connection.

### Player
- **Book a court** `/book?date=&len=&court=&start=` ✅. The most important screen.
  - Date strip: today up to the booking window (e.g. 14 days ahead).
  - Length choice: 60 / 90 / 120 minutes.
  - Grid of courts × start times (every 30 min), each cell free or taken, free cells show the price.
    Prices change during the day. Many cells: must work well on a narrow phone.
  - Pick a cell, then a summary: court, date, time, length, price, "Pay at the club", cancel deadline, Confirm.
  - Errors to show: someone just took this time; limit of 3 upcoming bookings reached; already booked on another court at that time.
- **My bookings** `/bookings?tab=upcoming|past` ✅: list of bookings, two tabs.
- **Booking detail** `/bookings/[id]` ✅: everything about one booking, cancel button (allowed until 24 h before the start;
  after that, explain why not). Shows the reason if the club cancelled it.
- **My account** `/account` 🔜: edit name/phone, change password, forgot password.

### Staff and admin
- **Front desk** `/desk?date=&booking=&court=&start=&closure=` ✅. Used all day, refreshes every minute.
  - Day timeline: one column per court, rows every 30 min (7 am to 2 am = 38 rows), bookings as blocks.
  - Block states to tell apart at a glance: unpaid, paid, no-show, court closed. Plus "now" and past time.
  - Click an empty cell: new booking for a registered player (search by name/phone) or a walk-in guest (name, optional phone).
  - Click a booking: side panel with player and contact, time, court, price, payment; actions: move (time/court,
    keep old price or take the new one), cancel with a reason, mark paid (cash / card / transfer), mark no-show,
    undo paid / undo no-show, notes, history (created, moved, cancelled, paid, no-show, notes, with who and when).
  - Closures: block one court or the whole club for a time range. If bookings are in the way, list them with phone
    numbers and ask before cancelling them all.
- **All bookings** `/bookings` ✅: table/list with filters (name or phone, date range, court, status, payment), 25 per page.
- **Players** `/players` 🔜: search, phone, booking count, no-shows, block/unblock, open a player's bookings.

### Admin only (all 🔜)
- **Dashboard** `/dashboard`: court usage % by day/court/hour, takings (paid vs unpaid, by method), no-shows, busiest times.
- **Courts & hours** `/courts`: add/edit courts (name, indoor/outdoor, description, photo, base price per hour),
  switch off/on, reorder. Opening hours per weekday (closed, or open–close, closing after midnight allowed).
- **Prices** `/prices`: price bands (label, weekdays, start–end time) with a price per court; preview of a week's prices.
- **Staff** `/staff`: add staff/admin accounts, switch off, reset password.
- **Club settings** `/settings`: contact details, about text, cancellation cut-off, booking window, start-time step,
  allowed lengths, default length.

### Shared
- App shell with role-based navigation that works on phones (thumb reach) and on desktop.
- In-app notification bell 🔜.
- Loading, empty, error and "not found" states for every page.

## Data you will display

- **Booking:** court, date, start and end time, length, price, status (booked, cancelled, no-show; a booked game that is
  over counts as played), payment (unpaid, or paid by cash/card/transfer), who booked (player or walk-in guest),
  cancel reason, notes, history.
- **Court:** name, indoor/outdoor, description, photo, base price, active or switched off.
- **User:** name, email, mobile, role, active or switched off.

## Hard requirements

- **Stack the design must fit:** Next.js 16 (App Router), Bootstrap 5.3 + react-bootstrap, lucide-react icons.
  All dropdowns are react-select (style them to match). Confirms and important alerts are SweetAlert2 (style them to match);
  quick messages are react-hot-toast. No browser `alert()` / `confirm()`.
- **Deep links:** every choice that matters (date, length, court, time, tab, filters, open booking) lives in the URL,
  so a reload or shared link opens the same view. Don't design state that can't be put in a link.
- **PWA:** design the app icons (favicon, 192, 512, maskable, apple-touch) and the offline screen.
- **Accessibility:** WCAG 2.1 AA. Status must never be shown by colour alone. Keyboard use of the booking grid and desk timeline.
- **Responsive:** phone, tablet and desktop, no horizontal page overflow (a grid may scroll inside its own box).
- Design both dense staff screens (desk, tables) and simple player screens; they don't have to look identical.

## Out of scope

Online payment, "find players / open matches", WhatsApp messaging.

## Where to look in the code

- Plan and decisions: `PLAN.md`. What is built: `PROGRESS.md`.
- Pages: `src/app/`. Components: `src/components/`. Navigation per role: `src/lib/nav.ts`.
- Before writing code, read `AGENTS.md` and `CLAUDE.md` (Next.js version notes, show a plan before big changes).
