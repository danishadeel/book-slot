import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, ChevronRight } from "lucide-react";
import { StatusBadge } from "@/components/booking/StatusBadge";
import { ComingSoon } from "@/components/ui/ComingSoon";
import { PageHeader } from "@/components/ui/PageHeader";
import { formatMoney } from "@/lib/club";
import { clubTime, clubToday, longDate } from "@/lib/dates";
import { requireUser } from "@/server/dal";
import { getMyBookings } from "@/server/queries";

export const metadata: Metadata = { title: "My bookings" };
// Live, signed-in data: opening this page waits for the server.
export const instant = false;

const TABS = { upcoming: "Upcoming", past: "Past" } as const;

export default async function BookingsPage({ searchParams }: PageProps<"/bookings">) {
  const user = await requireUser();
  const tab = (await searchParams).tab === "past" ? "past" : "upcoming";
  const bookings = await getMyBookings(user.id, tab);

  return (
    <>
      <PageHeader title="My bookings">
        <Link href="/book" className="btn btn-primary rounded-pill">Book a court</Link>
      </PageHeader>

      <nav className="d-flex gap-2" aria-label="Bookings">
        {(["upcoming", "past"] as const).map((t) => (
          <Link
            key={t}
            href={`/bookings?tab=${t}`}
            className={`chip text-decoration-none ${t === tab ? "active" : ""}`}
            aria-current={t === tab ? "page" : undefined}
          >
            {TABS[t]}
          </Link>
        ))}
      </nav>

      {bookings.length === 0 ? (
        <div className="card">
          <div className="card-body text-center text-muted-pc py-5">
            {tab === "upcoming" ? "You have no upcoming bookings." : "You have no past bookings."}
          </div>
        </div>
      ) : (
        <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
          {bookings.map((b) => (
            <li key={b.id}>
              <Link href={`/bookings/${b.id}`} className="card text-decoration-none text-body">
                <div className="card-body d-flex align-items-center gap-3">
                  <div className="flex-grow-1">
                    <div className="fw-semibold">{longDate(clubToday(b.startsAt))}</div>
                    <div>{clubTime(b.startsAt)} – {clubTime(b.endsAt)} · {b.courtName}</div>
                  </div>
                  <div className="text-end">
                    <StatusBadge status={b.status} />
                    <div className="small mt-1">{formatMoney(b.price)}</div>
                  </div>
                  <ChevronRight size={18} className="text-muted-pc flex-shrink-0" aria-hidden="true" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {user.role !== "player" && (
        <ComingSoon icon={CalendarCheck} title="Everyone's bookings" phase={3}>
          For now this page shows only the bookings you made for yourself.
        </ComingSoon>
      )}
    </>
  );
}
