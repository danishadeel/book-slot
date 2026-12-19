"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Alert, Form } from "react-bootstrap";
import toast from "react-hot-toast";
import { StatusBadge } from "@/components/booking/StatusBadge";
import { formatMoney } from "@/lib/club";
import { confirmDialog } from "@/lib/confirm";
import { clubTime, clubToday, clubWhen, fmtDate, longDate } from "@/lib/dates";
import { changeDeskBooking, type DeskChange } from "@/server/desk-actions";
import type { DeskBooking } from "@/server/queries";
import { MoveForm, type ClubSetup } from "./MoveForm";

const METHODS = { cash: "Cash", card: "Card", transfer: "Transfer" } as const;

const EVENTS: Record<DeskBooking["events"][number]["type"], string> = {
  created: "Booked",
  moved: "Moved",
  cancelled: "Cancelled",
  paid: "Paid",
  unpaid: "Payment undone",
  no_show: "Marked as no-show",
  no_show_undone: "No-show undone",
  notes: "Notes changed",
};

/** Everything staff can see and do about one booking. */
export function BookingPanel({ booking: b, setup, now }: { booking: DeskBooking; setup: ClubSetup; now: Date }) {
  const [pending, startTransition] = useTransition();
  const [moving, setMoving] = useState(false);
  const active = b.status === "booked" && b.endsAt > now;
  const paid = b.paymentStatus === "paid";

  const change = (c: DeskChange, done: string) =>
    startTransition(async () => {
      const { error } = await changeDeskBooking(b.id, c);
      if (error) toast.error(error);
      else toast.success(done);
    });

  const cancel = async () => {
    const { isConfirmed, value } = await confirmDialog.fire({
      title: "Cancel this booking?",
      text: `${b.name}, ${b.courtName}, ${clubWhen(b.startsAt, b.endsAt)}.${paid ? ` It is paid: refund ${formatMoney(b.price)} at the desk.` : ""}`,
      input: "text",
      inputLabel: "Reason (optional, the player can see it)",
      inputAttributes: { maxlength: "200" },
      confirmButtonText: "Yes, cancel it",
      cancelButtonText: "Keep it",
    });
    if (isConfirmed) change({ type: "cancelled", reason: String(value ?? "") }, "Booking cancelled");
  };

  const saveNotes = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    change({ type: "notes", notes: String(new FormData(e.currentTarget).get("notes")) }, "Notes saved");
  };

  return (
    <div className="d-flex flex-column gap-3">
      <div className="d-flex flex-wrap gap-2">
        <StatusBadge status={b.status} endsAt={b.endsAt} now={now} />
        <span className={`badge rounded-pill ${paid ? "bg-success-subtle text-success-emphasis" : "bg-warning-subtle text-warning-emphasis"}`}>
          {paid ? `Paid${b.paymentMethod ? `: ${METHODS[b.paymentMethod].toLowerCase()}` : ""}` : "Unpaid"}
        </span>
        {b.isGuest && <span className="badge rounded-pill bg-secondary-subtle text-secondary-emphasis">Walk-in</span>}
      </div>

      {b.status === "cancelled" && paid && (
        <Alert variant="warning" className="mb-0 py-2">
          Refund {formatMoney(b.price)} at the desk, then press &ldquo;Undo payment&rdquo;.
        </Alert>
      )}

      <dl className="row mb-0">
        <dt className="col-4">Phone</dt>
        <dd className="col-8">{b.phone ? <a href={`tel:${b.phone.replace(/[^\d+]/g, "")}`}>{b.phone}</a> : "None"}</dd>
        <dt className="col-4">Court</dt>
        <dd className="col-8">{b.courtName}</dd>
        <dt className="col-4">Date</dt>
        <dd className="col-8">{longDate(clubToday(b.startsAt))}</dd>
        <dt className="col-4">Time</dt>
        <dd className="col-8">{clubTime(b.startsAt)} – {clubTime(b.endsAt)}</dd>
        <dt className="col-4">Price</dt>
        <dd className="col-8 mb-0">{formatMoney(b.price)}</dd>
        {b.cancelReason && (
          <>
            <dt className="col-4 mt-2">Reason</dt>
            <dd className="col-8 mt-2 mb-0">{b.cancelReason}</dd>
          </>
        )}
      </dl>

      {!paid && b.status !== "cancelled" && (
        <div role="group" aria-label={`Take ${formatMoney(b.price)}`}>
          <div className="small fw-semibold mb-1">Take {formatMoney(b.price)}</div>
          <div className="d-flex gap-2">
            {(["cash", "card", "transfer"] as const).map((method) => (
              <button
                key={method}
                className="btn btn-primary rounded-pill flex-fill px-2"
                disabled={pending}
                onClick={() => change({ type: "paid", method }, `Paid: ${METHODS[method].toLowerCase()}`)}
              >
                {METHODS[method]}
              </button>
            ))}
          </div>
        </div>
      )}

      {moving && active ? (
        <MoveForm booking={b} setup={setup} now={now} onClose={() => setMoving(false)} />
      ) : (
        <div className="d-flex flex-wrap gap-2">
          {active && (
            <button className="btn btn-outline-primary rounded-pill" disabled={pending} onClick={() => setMoving(true)}>Move</button>
          )}
          {b.status === "booked" && b.startsAt <= now && (
            <button className="btn btn-outline-danger rounded-pill" disabled={pending} onClick={() => change({ type: "no_show" }, "Marked as no-show")}>
              No-show
            </button>
          )}
          {active && (
            <button className="btn btn-outline-danger rounded-pill" disabled={pending} onClick={cancel}>Cancel booking</button>
          )}
          {b.status === "no_show" && (
            <button className="btn btn-outline-primary rounded-pill" disabled={pending} onClick={() => change({ type: "no_show_undone" }, "No-show undone")}>
              Undo no-show
            </button>
          )}
          {paid && (
            <button className="btn btn-outline-secondary rounded-pill" disabled={pending} onClick={() => change({ type: "unpaid" }, "Payment undone")}>
              Undo payment
            </button>
          )}
        </div>
      )}

      <form onSubmit={saveNotes}>
        <Form.Label htmlFor="notes" className="small fw-semibold mb-1">Notes (staff only)</Form.Label>
        <Form.Control key={b.notes} id="notes" name="notes" as="textarea" rows={2} maxLength={1000} defaultValue={b.notes} />
        <button className="btn btn-sm btn-outline-primary rounded-pill mt-2" disabled={pending}>Save notes</button>
      </form>

      <section aria-label="History">
        <h3 className="section-title mb-2">History</h3>
        <ol className="list-unstyled small mb-0 d-flex flex-column gap-2">
          {b.events.map((e) => (
            <li key={e.id}>
              <b>{EVENTS[e.type]}</b>
              {e.detail && <>: {e.detail}</>}
              <div className="text-muted-pc">
                {e.by ?? "Deleted account"}, {fmtDate(clubToday(e.at), { day: "numeric", month: "short" })}, {clubTime(e.at)}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
