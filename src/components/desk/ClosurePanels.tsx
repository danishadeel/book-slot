"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Alert, Form, Spinner } from "react-bootstrap";
import toast from "react-hot-toast";
import { Select, type Option } from "@/components/ui/Select";
import { formatMinute, formatMoney } from "@/lib/club";
import { confirmDialog } from "@/lib/confirm";
import { addDays, clubTime, clubToday, clubWhen, longDate, weekdayOf } from "@/lib/dates";
import { addClosure, removeClosure } from "@/server/desk-actions";
import type { getDeskDay } from "@/server/queries";
import type { ClubSetup } from "./MoveForm";

type Affected = Extract<Awaited<ReturnType<typeof addClosure>>, { affected: unknown }>["affected"];

const WHOLE_CLUB = "all";

/** Close a court or the whole club. Bookings in the way are listed first, and only cancelled when staff agree. */
export function CloseCourtForm({ date, setup, onClose }: { date: string; setup: ClubSetup; onClose: () => void }) {
  const [saving, startSaving] = useTransition();
  const h = setup.hours[weekdayOf(date)];
  const at = (minute: number) => `${addDays(date, Math.floor(minute / 1440))}T${formatMinute(minute)}`;
  const [form, setForm] = useState({ courtId: "", from: at(h?.openMinute ?? 0), to: at(h?.closeMinute ?? 1440), reason: "" });
  const [asked, setAsked] = useState<Affected | null>(null);
  const [done, setDone] = useState<Affected | null>(null);
  const set = (changes: Partial<typeof form>) => {
    setForm((f) => ({ ...f, ...changes }));
    setAsked(null); // another time or court means other bookings
  };

  const options: Option[] = [
    { value: WHOLE_CLUB, label: "Whole club" },
    ...setup.courts.map((c) => ({ value: c.id, label: c.name })),
  ];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.courtId) return void toast.error("Choose what to close first.");
    startSaving(async () => {
      const result = await addClosure({
        ...form,
        courtId: form.courtId === WHOLE_CLUB ? null : form.courtId,
        cancelIds: asked?.map((b) => b.id) ?? [],
      });
      if ("error" in result) return void toast.error(result.error);
      if (!result.saved) {
        if (asked) toast.error("Another booking just came in. Check the list again.");
        return setAsked(result.affected);
      }
      toast.success(form.courtId === WHOLE_CLUB ? "Club closed for that time" : "Court closed for that time");
      if (result.affected.length) setDone(result.affected);
      else onClose();
    });
  };

  if (done) {
    return (
      <div className="d-flex flex-column gap-3">
        <Alert variant="warning" className="mb-0 py-2">
          {done.length === 1 ? "This booking is cancelled" : `These ${done.length} bookings are cancelled`}. The app doesn&apos;t send
          messages yet: please call the players.
        </Alert>
        <AffectedList items={done} />
        <button className="btn btn-primary rounded-pill" onClick={onClose}>Done</button>
      </div>
    );
  }

  return (
    <form className="d-flex flex-column gap-3" onSubmit={submit}>
      <div>
        <Form.Label htmlFor="close-court" className="small fw-semibold mb-1">What to close</Form.Label>
        <Select inputId="close-court" options={options} value={options.find((o) => o.value === form.courtId) ?? null} onChange={(o) => o && set({ courtId: o.value })} />
      </div>
      <Form.Group controlId="close-from">
        <Form.Label className="small fw-semibold mb-1">From</Form.Label>
        <Form.Control type="datetime-local" required value={form.from} onChange={(e) => set({ from: e.target.value })} />
      </Form.Group>
      <Form.Group controlId="close-to">
        <Form.Label className="small fw-semibold mb-1">To</Form.Label>
        <Form.Control type="datetime-local" required min={form.from} value={form.to} onChange={(e) => set({ to: e.target.value })} />
      </Form.Group>
      <Form.Group controlId="close-reason">
        <Form.Label className="small fw-semibold mb-1">Reason (optional, players can see it)</Form.Label>
        <Form.Control maxLength={200} placeholder="Maintenance, event…" value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} />
      </Form.Group>

      {asked && (
        <div role="alert">
          <p className="fw-semibold mb-2">
            {asked.length === 1 ? "1 booking is in the way. Closing will cancel it:" : `${asked.length} bookings are in the way. Closing will cancel them:`}
          </p>
          <AffectedList items={asked} />
        </div>
      )}
      <button className={`btn rounded-pill ${asked ? "btn-danger" : "btn-primary"}`} disabled={saving}>
        {saving ? <Spinner size="sm" aria-label="Closing…" />
          : asked ? `Close and cancel ${asked.length === 1 ? "this booking" : `these ${asked.length} bookings`}`
          : "Close"}
      </button>
    </form>
  );
}

function AffectedList({ items }: { items: Affected }) {
  return (
    <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
      {items.map((b) => (
        <li key={b.id} className="p-2 px-3 rounded-4 bg-light small">
          <div className="d-flex justify-content-between gap-2">
            <b>{b.name}</b>
            {b.phone ? <a href={`tel:${b.phone.replace(/[^\d+]/g, "")}`}>{b.phone}</a> : <span>No phone</span>}
          </div>
          <div>{b.courtName}, {clubWhen(b.startsAt, b.endsAt)}</div>
          {b.paymentStatus === "paid" && <div className="text-danger-emphasis">Paid: refund {formatMoney(b.price)}</div>}
        </li>
      ))}
    </ul>
  );
}

type Closure = Awaited<ReturnType<typeof getDeskDay>>["closures"][number];

export function ClosurePanel({ closure: c, courtName, onClose }: { closure: Closure; courtName: string; onClose: () => void }) {
  const [pending, startTransition] = useTransition();
  const moment = (d: Date) => `${longDate(clubToday(d))}, ${clubTime(d)}`;

  const remove = async () => {
    const { isConfirmed } = await confirmDialog.fire({
      title: "Open it again?",
      text: `${courtName} can be booked again at that time. Cancelled bookings don't come back.`,
      confirmButtonText: "Yes, open it",
      cancelButtonText: "Keep it closed",
    });
    if (!isConfirmed) return;
    startTransition(async () => {
      const { error } = await removeClosure(c.id);
      if (error) return void toast.error(error);
      toast.success("Open for booking again");
      onClose();
    });
  };

  return (
    <div className="d-flex flex-column gap-3">
      <dl className="row mb-0">
        <dt className="col-3">Closed</dt>
        <dd className="col-9">{courtName}</dd>
        <dt className="col-3">From</dt>
        <dd className="col-9">{moment(c.startsAt)}</dd>
        <dt className="col-3">To</dt>
        <dd className="col-9">{moment(c.endsAt)}</dd>
        <dt className="col-3">Reason</dt>
        <dd className="col-9 mb-0">{c.reason || "None given"}</dd>
      </dl>
      <button className="btn btn-outline-danger rounded-pill" disabled={pending} onClick={remove}>
        {pending ? <Spinner size="sm" aria-label="Removing…" /> : "Remove this closure"}
      </button>
    </div>
  );
}
