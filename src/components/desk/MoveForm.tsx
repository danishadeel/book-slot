"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Form, Spinner } from "react-bootstrap";
import toast from "react-hot-toast";
import { Select, type Option } from "@/components/ui/Select";
import { formatMinute12, formatMoney } from "@/lib/club";
import { minuteOn, weekdayOf } from "@/lib/dates";
import { currentClubDay, deskSlots } from "@/lib/slots";
import { moveDeskBooking } from "@/server/desk-actions";
import type { DeskBooking, getClubSetup } from "@/server/queries";

export type ClubSetup = Awaited<ReturnType<typeof getClubSetup>>;

export function MoveForm({ booking: b, setup, now, onClose }: {
  booking: DeskBooking;
  setup: ClubSetup;
  now: Date;
  onClose: () => void;
}) {
  const { settings, courts, hours, bands } = setup;
  const [saving, startSaving] = useTransition();
  const day = currentClubDay(b.startsAt, hours);
  const [form, setForm] = useState({
    courtId: b.courtId,
    date: day,
    start: minuteOn(day, b.startsAt),
    length: (+b.endsAt - +b.startsAt) / 60_000,
    keepPrice: false,
  });
  const set = (changes: Partial<typeof form>) => setForm((f) => ({ ...f, ...changes }));

  const court = courts.find((c) => c.id === form.courtId);
  const slots = court && form.date
    ? deskSlots({ ...form, court, bands, hours: hours[weekdayOf(form.date)] ?? null, step: settings.slotStepMinutes, now })
    : [];
  const slot = slots.find((s) => s.minute === form.start);
  const paid = b.paymentStatus === "paid";

  const courtOptions: Option[] = courts.map((c) => ({ value: c.id, label: c.name }));
  const startOptions: Option<number>[] = slots.map((s) => ({ value: s.minute, label: formatMinute12(s.minute) }));
  const lengthOptions: Option<number>[] = [...new Set([...settings.durations, form.length])]
    .sort((x, y) => x - y)
    .map((n) => ({ value: n, label: `${n} min` }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    startSaving(async () => {
      const { error } = await moveDeskBooking({ id: b.id, ...form });
      if (error) return void toast.error(error);
      toast.success("Booking moved");
      onClose();
    });
  };

  return (
    <form className="p-3 rounded-4 bg-light d-flex flex-column gap-3" onSubmit={submit} aria-label="Move booking">
      <div>
        <Form.Label htmlFor="move-court" className="small fw-semibold mb-1">Court</Form.Label>
        <Select inputId="move-court" options={courtOptions} value={courtOptions.find((o) => o.value === form.courtId) ?? null} onChange={(o) => o && set({ courtId: o.value })} />
      </div>
      <div>
        <Form.Label htmlFor="move-date" className="small fw-semibold mb-1">Day</Form.Label>
        <Form.Control id="move-date" type="date" required value={form.date} onChange={(e) => set({ date: e.target.value })} />
        <Form.Text className="text-muted-pc">Times after midnight belong to the evening before.</Form.Text>
      </div>
      <div className="row g-2">
        <div className="col-6">
          <Form.Label htmlFor="move-start" className="small fw-semibold mb-1">Start</Form.Label>
          <Select
            inputId="move-start"
            isSearchable
            options={startOptions}
            value={startOptions.find((o) => o.value === form.start) ?? null}
            noOptionsMessage={() => "No times on this day"}
            onChange={(o) => o && set({ start: o.value })}
          />
        </div>
        <div className="col-6">
          <Form.Label htmlFor="move-length" className="small fw-semibold mb-1">Length</Form.Label>
          <Select inputId="move-length" options={lengthOptions} value={lengthOptions.find((o) => o.value === form.length) ?? null} onChange={(o) => o && set({ length: o.value })} />
        </div>
      </div>

      {slot && (paid ? (
        <div className="small">Already paid: the price stays {formatMoney(b.price)}.</div>
      ) : slot.price === b.price ? (
        <div className="small">The price stays {formatMoney(b.price)}.</div>
      ) : (
        <div>
          <div className="small">
            New price: <b>{formatMoney(form.keepPrice ? b.price : slot.price)}</b>
          </div>
          <Form.Check
            id="move-keep"
            label={`Keep the old price (${formatMoney(b.price)})`}
            checked={form.keepPrice}
            onChange={(e) => set({ keepPrice: e.target.checked })}
          />
        </div>
      ))}

      <div className="d-flex gap-2">
        <button className="btn btn-primary rounded-pill" disabled={saving || !slot}>
          {saving ? <Spinner size="sm" aria-label="Moving…" /> : "Move booking"}
        </button>
        <button type="button" className="btn btn-light rounded-pill" disabled={saving} onClick={onClose}>Back</button>
      </div>
    </form>
  );
}
