"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useTransition, type CSSProperties, type ReactNode } from "react";
import { Form } from "react-bootstrap";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { formatMinute, formatMinute12 } from "@/lib/club";
import { addDays, clubTime, longDate, minuteOn, weekdayOf } from "@/lib/dates";
import { deskSlots } from "@/lib/slots";
import type { getDeskDay } from "@/server/queries";
import { BookingPanel } from "./BookingPanel";
import { CloseCourtForm, ClosurePanel } from "./ClosurePanels";
import styles from "./desk.module.scss";
import { NewBookingForm } from "./NewBookingForm";

/** Height of a minute: 30 minutes are tall enough to tap. */
const PX = 1.5;

const focusOnOpen = (el: HTMLElement | null) => el?.focus({ preventScroll: true });

/** One club day with a column per court. The day and the open panel live in the URL. */
export function DeskView({ day, now }: { day: Awaited<ReturnType<typeof getDeskDay>>; now: Date }) {
  const { date, today, settings, courts, hours, bands } = day;
  const router = useRouter();
  const params = useSearchParams();
  const [loading, startLoading] = useTransition();

  // Bookings made online appear by themselves.
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) router.refresh();
    }, 60_000);
    return () => clearInterval(timer);
  }, [router]);

  // Everything below counts in minutes from the club day's midnight.
  const step = settings.slotStepMinutes;
  const h = hours[weekdayOf(date)];
  const isOpen = h && !h.isClosed;
  const span = <T extends { startsAt: Date; endsAt: Date }>(x: T) => ({
    ...x, from: minuteOn(date, x.startsAt), to: minuteOn(date, x.endsAt),
  });
  const bookings = day.bookings.filter((b) => b.status !== "cancelled").map(span);
  // Bookings stay visible when the opening hours change after they were made.
  const first = Math.min(...(isOpen ? [h.openMinute] : []), ...bookings.map((b) => b.from));
  const last = Math.max(...(isOpen ? [h.closeMinute] : []), ...bookings.map((b) => b.to));
  const open = Math.floor(first / step) * step;
  const close = Math.ceil(last / step) * step;
  const closures = day.closures.map(span).map((c) => ({ ...c, from: Math.max(open, c.from), to: Math.min(close, c.to) }));
  const closuresOf = (courtId: string) => closures.filter((c) => (c.courtId ?? courtId) === courtId && c.from < c.to);

  const starts = courts[0]
    ? deskSlots({ date, hours: h ?? null, step, bands, now, court: courts[0], length: Math.min(...settings.durations) }).map((s) => s.minute)
    : [];
  /** What blocks a court: no-shows don't, they free it. */
  const blocksOf = (courtId: string) => [
    ...bookings.filter((b) => b.courtId === courtId && b.status !== "no_show"),
    ...closuresOf(courtId),
  ];
  const isFree = (courtId: string, m: number) => !blocksOf(courtId).some((b) => b.from < m + step && b.to > m);

  // The open panel. It changes only the URL: everything it shows is already here.
  const opener = useRef<Element | null>(null);
  const urlWith = (panel: Record<string, string>) => `/desk?${new URLSearchParams({ date, ...panel })}`;
  const openPanel = (panel: Record<string, string>) => {
    opener.current = document.activeElement;
    window.history.pushState(null, "", urlWith(panel));
  };
  const closePanel = () => {
    window.history.pushState(null, "", urlWith({}));
    if (opener.current instanceof HTMLElement) opener.current.focus({ preventScroll: true });
  };
  const goTo = (d: string) => startLoading(() => router.push(`/desk?date=${d}`));

  const booking = day.bookings.find((b) => b.id === params.get("booking"));
  const closure = day.closures.find((c) => String(c.id) === params.get("closure"));
  const court = courts.find((c) => c.id === params.get("court"));
  const start = starts.find((m) => formatMinute(m) === params.get("start"));

  let panel: { key: string; title: string; body: ReactNode } | null = null;
  if (booking) {
    panel = { key: booking.id, title: booking.name, body: <BookingPanel booking={booking} setup={day} now={now} /> };
  } else if (closure) {
    const name = courts.find((c) => c.id === closure.courtId)?.name ?? "Whole club";
    panel = { key: `closure-${closure.id}`, title: "Closure", body: <ClosurePanel closure={closure} courtName={name} onClose={closePanel} /> };
  } else if (params.has("close")) {
    panel = { key: "close", title: "Close a court", body: <CloseCourtForm date={date} setup={day} onClose={closePanel} /> };
  } else if (court && params.has("start")) {
    const free = start !== undefined && isFree(court.id, start);
    panel = {
      key: `${court.id}-${params.get("start")}`,
      title: "New booking",
      body: free ? (
        <NewBookingForm
          date={date}
          court={court}
          start={start}
          freeUntil={Math.min(h!.closeMinute, ...blocksOf(court.id).filter((b) => b.from > start).map((b) => b.from))}
          setup={day}
          now={now}
          onBooked={(id) => openPanel({ booking: id })}
        />
      ) : (
        <p className="mb-0 text-muted-pc">This time isn&apos;t free any more. Pick another.</p>
      ),
    };
  }

  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = booking ? minuteOn(date, booking.startsAt) : (start ?? (date === today ? minuteOn(date, now) : null));
    if (target !== null) scroller.current?.scrollTo({ top: (target - 90 - open) * PX });
    // 90 minutes earlier, to see the games already running.
    // Only when a day opens: the refresh every minute must not move the page under someone's finger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const place = (from: number, to: number): CSSProperties => ({ top: (from - open) * PX, height: (to - from) * PX });

  return (
    <>
      <PageHeader title="Front desk" subtitle={longDate(date)}>
        <div className="d-flex flex-wrap align-items-center gap-2">
          <button className="icon-btn" aria-label="Day before" onClick={() => goTo(addDays(date, -1))}><ChevronLeft size={20} /></button>
          <Form.Control
            key={date}
            type="date"
            aria-label="Day"
            className={styles.date}
            defaultValue={date}
            onChange={(e) => e.target.value && goTo(e.target.value)}
          />
          <button className="icon-btn" aria-label="Day after" onClick={() => goTo(addDays(date, 1))}><ChevronRight size={20} /></button>
          <button className="chip" aria-pressed={date === today} onClick={() => goTo(today)}>Today</button>
          <button className="chip" onClick={() => openPanel({ close: "1" })}>Close a court</button>
        </div>
      </PageHeader>

      <div className={styles.layout}>
        {courts.length === 0 || (!isOpen && bookings.length === 0) ? (
          <div className="card flex-grow-1">
            <div className="card-body text-center text-muted-pc py-5">
              {courts.length === 0 ? "There are no courts yet." : "The club is closed on this day."}
            </div>
          </div>
        ) : (
          <div
            ref={scroller}
            className={`card ${styles.board}`}
            aria-busy={loading}
            style={{ "--courts": courts.length, "--row": `${step * PX}px` } as CSSProperties}
          >
            <div className={styles.corner} />
            {courts.map((c) => <div key={c.id} className={styles.court} aria-hidden="true">{c.name}</div>)}

            <div className={styles.times} style={{ height: (close - open) * PX }} aria-hidden="true">
              {Array.from({ length: (close - open) / step }, (_, i) => open + i * step).map((m) => (
                <span key={m} style={{ top: (m - open) * PX }}>{formatMinute12(m)}</span>
              ))}
            </div>

            {courts.map((c) => (
              <div key={c.id} className={styles.column} role="group" aria-label={c.name}>
                {starts.filter((m) => isFree(c.id, m)).map((m) => (
                  <button
                    key={m}
                    className={styles.free}
                    style={place(m, m + step)}
                    aria-label={`${c.name}, ${formatMinute12(m)}, free`}
                    aria-pressed={!booking && court === c && start === m}
                    onClick={() => openPanel({ court: c.id, start: formatMinute(m) })}
                  >
                    + {formatMinute12(m)}
                  </button>
                ))}
                {closuresOf(c.id).map((x) => (
                  <button
                    key={x.id}
                    className={`${styles.block} ${styles.closed}`}
                    style={place(x.from, x.to)}
                    aria-pressed={closure?.id === x.id}
                    onClick={() => openPanel({ closure: String(x.id) })}
                  >
                    <b>Closed</b>
                    <span>{x.reason}</span>
                  </button>
                ))}
                {bookings.filter((b) => b.courtId === c.id).map((b) => {
                  const noShow = b.status === "no_show";
                  const paid = b.paymentStatus === "paid";
                  // A no-show frees its court, so it only takes half the width: the other half can be booked again.
                  const shares = !noShow && bookings.some((o) => o.courtId === c.id && o.status === "no_show" && o.from < b.to && o.to > b.from);
                  return (
                    <button
                      key={b.id}
                      className={`${styles.block} ${noShow ? styles.noShow : paid ? styles.paid : styles.unpaid} ${shares ? styles.right : ""}`}
                      style={place(b.from, b.to)}
                      aria-pressed={booking?.id === b.id}
                      onClick={() => openPanel({ booking: b.id })}
                    >
                      <b>{b.name}</b>
                      <span>{clubTime(b.startsAt)} – {clubTime(b.endsAt)}</span>
                      <span>{noShow ? "No-show" : paid ? "Paid" : "Unpaid"}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        )}

        {panel && (
          <aside
            key={panel.key}
            className={`card ${styles.panel}`}
            aria-labelledby="panel-title"
            onKeyDown={(e) => e.key === "Escape" && !e.defaultPrevented && closePanel()}
          >
            <div className="card-body">
              <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                <h2 id="panel-title" ref={focusOnOpen} tabIndex={-1} className="h5 mb-0 mt-2 outline-0">{panel.title}</h2>
                <button className="icon-btn" aria-label="Close panel" onClick={closePanel}><X size={20} /></button>
              </div>
              {panel.body}
            </div>
          </aside>
        )}
      </div>
    </>
  );
}
