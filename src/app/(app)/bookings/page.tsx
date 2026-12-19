import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { BookingCard } from "@/components/booking/BookingCard";
import { BookingFilters } from "@/components/booking/BookingFilters";
import { PageHeader } from "@/components/ui/PageHeader";
import { clubToday } from "@/lib/dates";
import { requireUser } from "@/server/dal";
import { getAllBookings, getCourts, getMyBookings } from "@/server/queries";

export const metadata: Metadata = { title: "Bookings" };
// Live, signed-in data: opening this page waits for the server.
export const instant = false;

const TABS = { upcoming: "Upcoming", past: "Past" } as const;

export default async function BookingsPage({ searchParams }: PageProps<"/bookings">) {
  const user = await requireUser();
  const params = await searchParams;
  if (user.role !== "player") return <AllBookings params={params} />;

  const now = new Date();
  const tab = params.tab === "past" ? "past" : "upcoming";
  const bookings = await getMyBookings(user.id, tab, now);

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
        <Empty>{tab === "upcoming" ? "You have no upcoming bookings." : "You have no past bookings."}</Empty>
      ) : (
        <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
          {bookings.map((b) => <li key={b.id}><BookingCard booking={b} now={now} /></li>)}
        </ul>
      )}
    </>
  );
}

const filterSchema = z.object({
  from: z.iso.date().optional().catch(undefined),
  to: z.iso.date().optional().catch(undefined),
  court: z.uuid().optional().catch(undefined),
  status: z.enum(["booked", "completed", "cancelled", "no_show"]).optional().catch(undefined),
  pay: z.enum(["paid", "unpaid"]).optional().catch(undefined),
  q: z.string().trim().max(80).optional().catch(undefined),
  page: z.coerce.number().int().min(1).catch(1),
});

/** Everyone's bookings, for staff and admins. Starts today unless the link says otherwise. */
async function AllBookings({ params }: { params: Record<string, string | string[] | undefined> }) {
  const now = new Date();
  const f = filterSchema.parse(params);
  const from = params.from === undefined ? clubToday(now) : f.from;
  const [{ bookings, total, page, pages }, courts] = await Promise.all([
    getAllBookings({ ...f, from, courtId: f.court }, now),
    getCourts({ activeOnly: false }),
  ]);
  const pageLink = (n: number) => {
    const next = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => typeof e[1] === "string"));
    next.set("page", String(n));
    return `/bookings?${next}`;
  };

  return (
    <>
      <PageHeader title="Bookings" subtitle={total === 1 ? "1 booking" : `${total} bookings`} />
      <BookingFilters from={from ?? ""} to={f.to ?? ""} courts={courts.map((c) => ({ value: c.id, label: c.name }))} />
      {bookings.length === 0 ? (
        <Empty>No bookings match these filters.</Empty>
      ) : (
        <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
          {bookings.map((b) => <li key={b.id}><BookingCard booking={b} person={b} now={now} /></li>)}
        </ul>
      )}
      {pages > 1 && (
        <nav className="d-flex align-items-center justify-content-center gap-3" aria-label="Pages">
          {page > 1 && <Link className="chip text-decoration-none" href={pageLink(page - 1)}>Previous</Link>}
          <span>Page {page} of {pages}</span>
          {page < pages && <Link className="chip text-decoration-none" href={pageLink(page + 1)}>Next</Link>}
        </nav>
      )}
    </>
  );
}

function Empty({ children }: { children: string }) {
  return (
    <div className="card">
      <div className="card-body text-center text-muted-pc py-5">{children}</div>
    </div>
  );
}
