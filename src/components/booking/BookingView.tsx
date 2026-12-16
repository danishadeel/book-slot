"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Fragment, useEffect, useRef, useTransition } from "react";
import { Spinner } from "react-bootstrap";
import toast from "react-hot-toast";
import { CURRENCY } from "@/lib/club";
import { createBooking } from "@/server/actions";
import styles from "./booking.module.scss";

/** Texts arrive formatted from the server, in the club's time zone. */
type Props = {
  date: string;
  length: number;
  days: { date: string; top: string; bottom: string; label: string }[];
  durations: number[];
  courts: { id: string; name: string; kind: string }[];
  rows: {
    start: string;
    time: string;
    endTime: string;
    day: string;
    afterMidnight: boolean;
    /** null when the game starts too soon to be cancelled online. */
    cancelUntil: string | null;
    /** `amount` is the price without the currency, to fit four courts on a phone. */
    cells: { courtId: string; price: string; amount: string; free: boolean }[];
  }[];
};

export function BookingView({ date, length, days, durations, courts, rows }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const [loading, startLoading] = useTransition();
  const [booking, startBooking] = useTransition();

  // Everything the player picks lives in the URL.
  const courtId = params.get("court");
  const start = params.get("start");
  const row = rows.find((r) => r.start === start);
  const cell = row?.cells.find((c) => c.courtId === courtId && c.free);
  const court = courts.find((c) => c.id === courtId);

  // Keep the chosen day and time in sight, also when a shared link opens the page.
  // The braces matter: scrollIntoView returns a promise in newer browsers, and an effect must not.
  const dayRef = useRef<HTMLButtonElement>(null);
  const cellRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    dayRef.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [date]);
  useEffect(() => {
    cellRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [date, length, courtId, start]);

  const urlWith = (changes: Record<string, string>) => {
    const next = new URLSearchParams({ date, len: String(length) });
    if (courtId && start) {
      next.set("court", courtId);
      next.set("start", start);
    }
    for (const [k, v] of Object.entries(changes)) next.set(k, v);
    return `/book?${next}`;
  };
  const go = (changes: Record<string, string>) =>
    startLoading(() => router.replace(urlWith(changes), { scroll: false }));
  // The grid is already here, so picking a cell only changes the URL: no trip to the server.
  const pick = (court: string, start: string) => window.history.replaceState(null, "", urlWith({ court, start }));

  const confirm = () =>
    startBooking(async () => {
      // On success the action opens the new booking, so only an error comes back.
      const result = await createBooking({ date, length, courtId: courtId!, start: start! });
      if (result?.error) toast.error(result.error);
    });

  return (
    <>
      <div className={styles.days} role="group" aria-label="Day">
        {days.map((d) => (
          <button
            key={d.date}
            ref={d.date === date ? dayRef : undefined}
            className={styles.day}
            aria-pressed={d.date === date}
            aria-label={d.label}
            onClick={() => go({ date: d.date })}
          >
            <span>{d.top}</span>
            <b>{d.bottom}</b>
          </button>
        ))}
      </div>

      <div className="d-flex flex-wrap gap-2" role="group" aria-label="Length of the game">
        {durations.map((n) => (
          <button key={n} className="chip" aria-pressed={n === length} onClick={() => go({ len: String(n) })}>
            {n} min
          </button>
        ))}
      </div>

      <div className="row g-3">
        <div className="col-xl-8">
          {rows.length === 0 ? (
            <div className="card">
              <div className="card-body text-center text-muted-pc py-5">No times left on this day. Try another one.</div>
            </div>
          ) : (
            <div className={`card ${styles.grid}`} aria-busy={loading}>
              <table>
                <caption className="visually-hidden">Free times and prices for a {length} minute game</caption>
                <thead>
                  <tr>
                    <th scope="col">
                      Start
                      <small className="d-block fw-normal text-muted-pc">{CURRENCY}</small>
                    </th>
                    {courts.map((c) => (
                      <th key={c.id} scope="col">
                        {c.name}
                        <small className="d-block fw-normal text-muted-pc">{c.kind}</small>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <Fragment key={r.start}>
                      {r.afterMidnight && !rows[i - 1]?.afterMidnight && (
                        <tr>
                          <td colSpan={courts.length + 1} className={styles.midnight}>After midnight: {r.day}</td>
                        </tr>
                      )}
                      <tr>
                        <th scope="row">{r.time}</th>
                        {r.cells.map((c, j) => (
                          <td key={c.courtId}>
                            {c.free ? (
                              <button
                                ref={c === cell ? cellRef : undefined}
                                className={styles.free}
                                aria-pressed={c === cell}
                                aria-label={`${courts[j]!.name}, ${r.time}, ${c.price}`}
                                disabled={loading || booking}
                                onClick={() => pick(c.courtId, r.start)}
                              >
                                {c.amount}
                              </button>
                            ) : (
                              <span className={styles.taken}>Taken</span>
                            )}
                          </td>
                        ))}
                      </tr>
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className={`col-xl-4 ${styles.side}`}>
          <section className="card" aria-label="Your booking" aria-live="polite">
            <div className="card-body">
              {row && cell && court ? (
                <>
                  <div className="d-flex justify-content-between gap-3">
                    <div>
                      <h2 className="h5 mb-1">{court.name}</h2>
                      <div>{row.day}</div>
                      <div>{row.time} – {row.endTime} · {length} min</div>
                    </div>
                    <div className="text-end">
                      <div className="h5 mb-1">{cell.price}</div>
                      <div className="small text-muted-pc">Pay at the club</div>
                    </div>
                  </div>
                  <p className="small text-muted-pc mt-1 mb-2">
                    {row.cancelUntil
                      ? `You can cancel until ${row.cancelUntil}.`
                      : "This game starts soon, so you can't cancel it online."}
                  </p>
                  <button className="btn btn-primary rounded-pill w-100" disabled={loading || booking} onClick={confirm}>
                    {booking ? <Spinner size="sm" aria-label="Booking…" /> : "Confirm booking"}
                  </button>
                </>
              ) : (
                <p className="mb-0 text-muted-pc">
                  {courtId && start ? "The time you picked isn't free. Pick another." : "Pick a free time to see your booking here."}
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
