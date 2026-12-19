"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Form, Spinner } from "react-bootstrap";
import toast from "react-hot-toast";
import { AsyncSelect, Select, type Option } from "@/components/ui/Select";
import { formatMinute12, formatMoney } from "@/lib/club";
import { longDate, weekdayOf } from "@/lib/dates";
import { deskSlots } from "@/lib/slots";
import { createDeskBooking, searchPlayers } from "@/server/desk-actions";
import type { ClubSetup } from "./MoveForm";

type Player = Awaited<ReturnType<typeof searchPlayers>>[number];

// Wait for a pause in the typing before asking the server.
let typing: ReturnType<typeof setTimeout>;
const loadPlayers = (q: string) =>
  new Promise<Player[]>((resolve) => {
    clearTimeout(typing);
    typing = setTimeout(() => {
      searchPlayers(q).then(resolve, () => {
        toast.error("The search didn't work. Check the connection.");
        resolve([]);
      });
    }, 250);
  });

export function NewBookingForm({ date, court, start, freeUntil, setup, now, onBooked }: {
  date: string;
  court: ClubSetup["courts"][number];
  start: number;
  /** Minute at which the court's next booking or closure starts, or the club closes. */
  freeUntil: number;
  setup: ClubSetup;
  now: Date;
  onBooked: (id: string) => void;
}) {
  const { settings, hours, bands } = setup;
  const [saving, startSaving] = useTransition();
  const [guest, setGuest] = useState(false);
  const [player, setPlayer] = useState<Player | null>(null);
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [picked, setPicked] = useState(settings.defaultDuration);

  const lengths = settings.durations.filter((n) => start + n <= freeUntil);
  const length = lengths.includes(picked) ? picked : lengths.at(-1);
  if (!length) {
    return (
      <p className="mb-0 text-muted-pc">
        Only {freeUntil - start} minutes are free here, and the shortest game is {Math.min(...settings.durations)}. Pick another time.
      </p>
    );
  }
  const slot = deskSlots({
    date, length, court, bands, now, hours: hours[weekdayOf(date)] ?? null, step: settings.slotStepMinutes,
  }).find((s) => s.minute === start);
  const lengthOptions: Option<number>[] = lengths.map((n) => ({ value: n, label: `${n} min` }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!guest && !player) return void toast.error("Choose a player first.");
    startSaving(async () => {
      const result = await createDeskBooking({
        date, start, length, courtId: court.id,
        who: guest ? { guestName, guestPhone } : { playerId: player!.id },
      });
      if ("error" in result) return void toast.error(result.error);
      toast.success("Court booked");
      onBooked(result.id);
    });
  };

  return (
    <form className="d-flex flex-column gap-3" onSubmit={submit}>
      <div>
        <div className="fw-semibold">{court.name}</div>
        <div>{longDate(date)}{start >= 1440 && ", after midnight"}</div>
        <div>{formatMinute12(start)} – {formatMinute12(start + length)}</div>
      </div>

      <div className="d-flex gap-2" role="group" aria-label="Who is it for?">
        <button type="button" className="chip" aria-pressed={!guest} onClick={() => setGuest(false)}>Player</button>
        <button type="button" className="chip" aria-pressed={guest} onClick={() => setGuest(true)}>Walk-in</button>
      </div>

      {guest ? (
        <>
          <Form.Group controlId="guest-name">
            <Form.Label className="small fw-semibold mb-1">Name</Form.Label>
            <Form.Control required maxLength={80} autoComplete="off" value={guestName} onChange={(e) => setGuestName(e.target.value)} />
          </Form.Group>
          <Form.Group controlId="guest-phone">
            <Form.Label className="small fw-semibold mb-1">Phone (optional)</Form.Label>
            <Form.Control type="tel" maxLength={20} autoComplete="off" value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} />
          </Form.Group>
        </>
      ) : (
        <div>
          <Form.Label htmlFor="player" className="small fw-semibold mb-1">Player</Form.Label>
          <AsyncSelect<Player>
            inputId="player"
            placeholder="Name or phone"
            loadOptions={loadPlayers}
            value={player}
            onChange={setPlayer}
            getOptionValue={(p) => p.id}
            getOptionLabel={(p) => p.name}
            formatOptionLabel={(p, { context }) => (
              <>
                {p.name}
                {context === "menu" && <small className="d-block">{p.phone}</small>}
              </>
            )}
            noOptionsMessage={({ inputValue }) => (inputValue.trim().length < 2 ? "Type at least 2 letters or 3 digits" : "No player found")}
          />
        </div>
      )}

      <div>
        <Form.Label htmlFor="length" className="small fw-semibold mb-1">Length</Form.Label>
        <Select inputId="length" options={lengthOptions} value={lengthOptions.find((o) => o.value === length)} onChange={(o) => o && setPicked(o.value)} />
      </div>

      <button className="btn btn-primary rounded-pill" disabled={saving || !slot}>
        {saving ? <Spinner size="sm" aria-label="Booking…" /> : slot ? `Book for ${formatMoney(slot.price)}` : "This time is over"}
      </button>
    </form>
  );
}
