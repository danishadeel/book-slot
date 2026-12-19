import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { formatMoney } from "@/lib/club";
import { clubTime, clubToday, longDate } from "@/lib/dates";
import type { BookingStatus } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";

/** One line of a bookings list. `person` is shown to staff only. */
export function BookingCard({ booking: b, person, now }: {
  booking: { id: string; startsAt: Date; endsAt: Date; courtName: string; status: BookingStatus; price: number; paymentStatus: string };
  person?: { name: string; phone: string | null };
  now: Date;
}) {
  return (
    <Link href={`/bookings/${b.id}`} className="card text-decoration-none text-body">
      <div className="card-body d-flex align-items-center gap-3">
        <div className="flex-grow-1">
          {person && <div className="fw-semibold">{person.name}{person.phone && <span className="fw-normal text-muted-pc"> · {person.phone}</span>}</div>}
          <div className={person ? "" : "fw-semibold"}>{longDate(clubToday(b.startsAt))}</div>
          <div>{clubTime(b.startsAt)} – {clubTime(b.endsAt)} · {b.courtName}</div>
        </div>
        <div className="text-end">
          <StatusBadge status={b.status} endsAt={b.endsAt} now={now} />
          <div className="small mt-1">{formatMoney(b.price)}</div>
          {person && <div className="small text-muted-pc">{b.paymentStatus === "paid" ? "Paid" : "Unpaid"}</div>}
        </div>
        <ChevronRight size={18} className="text-muted-pc flex-shrink-0" aria-hidden="true" />
      </div>
    </Link>
  );
}
