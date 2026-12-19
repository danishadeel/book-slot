import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CircleCheck } from "lucide-react";
import { z } from "zod";
import { CancelButton } from "@/components/booking/CancelButton";
import { StatusBadge } from "@/components/booking/StatusBadge";
import { BookingPanel } from "@/components/desk/BookingPanel";
import { PageHeader } from "@/components/ui/PageHeader";
import { formatMoney } from "@/lib/club";
import { clubTime, clubToday, longDate } from "@/lib/dates";
import { cancelDeadline } from "@/lib/slots";
import { requireUser } from "@/server/dal";
import { getClubSettings, getClubSetup, getDeskBooking, getMyBooking } from "@/server/queries";

export const metadata: Metadata = { title: "Booking" };
// Live, signed-in data: opening this page waits for the server.
export const instant = false;

export default async function BookingPage({ params, searchParams }: PageProps<"/bookings/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const { booked } = await searchParams;
  if (!z.uuid().safeParse(id).success) notFound();
  if (user.role !== "player") return <StaffBooking id={id} />;
  const [b, settings] = await Promise.all([getMyBooking(user.id, id), getClubSettings()]);
  if (!b) notFound();

  const now = new Date();
  const day = longDate(clubToday(b.startsAt));
  const time = `${clubTime(b.startsAt)} – ${clubTime(b.endsAt)}`;
  const deadline = cancelDeadline(b.startsAt, settings.cancelCutoffHours);
  const active = b.status === "booked" && b.endsAt > now;

  return (
    <>
      <Link href="/bookings" className="d-inline-flex align-items-center gap-1 text-decoration-none fw-semibold">
        <ArrowLeft size={18} aria-hidden="true" /> My bookings
      </Link>
      {booked && active && (
        <div className="alert alert-success d-flex align-items-center gap-2 mb-0" role="status">
          <CircleCheck size={20} className="flex-shrink-0" aria-hidden="true" /> Your court is booked. See you at the club!
        </div>
      )}
      <PageHeader title={b.courtName} subtitle={b.courtKind === "indoor" ? "Indoor" : "Outdoor"}>
        <StatusBadge status={b.status} endsAt={b.endsAt} now={now} />
      </PageHeader>

      <div className="card">
        <div className="card-body">
          <dl className="row mb-0">
            <dt className="col-4 col-md-2">Date</dt>
            <dd className="col-8 col-md-10">{day}</dd>
            <dt className="col-4 col-md-2">Time</dt>
            <dd className="col-8 col-md-10">{time}</dd>
            <dt className="col-4 col-md-2">Price</dt>
            <dd className="col-8 col-md-10 mb-0">
              {formatMoney(b.price)}
              {b.paymentStatus === "paid" ? " · paid" : active && " · pay at the club"}
            </dd>
            {b.cancelReason && (
              <>
                <dt className="col-4 col-md-2 mt-2">Reason</dt>
                <dd className="col-8 col-md-10 mt-2 mb-0">{b.cancelReason}</dd>
              </>
            )}
          </dl>
        </div>
      </div>

      {active && (deadline > now ? (
        <div className="d-flex flex-wrap align-items-center gap-3">
          <CancelButton id={b.id} summary={`${b.courtName}, ${day}, ${time}`} />
          <span className="small text-muted-pc">
            You can cancel until {longDate(clubToday(deadline))}, {clubTime(deadline)}.
          </span>
        </div>
      ) : (
        <p className="text-muted-pc mb-0">
          It&apos;s too late to cancel online. Please call the club{settings.phone && ` on ${settings.phone}`}.
        </p>
      ))}
    </>
  );
}

/** The same panel as on the front desk, for any booking. */
async function StaffBooking({ id }: { id: string }) {
  const [b, setup] = await Promise.all([getDeskBooking(id), getClubSetup()]);
  if (!b) notFound();
  return (
    <>
      <Link href="/bookings" className="d-inline-flex align-items-center gap-1 text-decoration-none fw-semibold">
        <ArrowLeft size={18} aria-hidden="true" /> Bookings
      </Link>
      <PageHeader title={b.name}>
        <Link href={`/desk?booking=${b.id}`} className="btn btn-outline-primary rounded-pill">See the day</Link>
      </PageHeader>
      <div className="card" style={{ maxWidth: "36rem" }}>
        <div className="card-body"><BookingPanel booking={b} setup={setup} now={new Date()} /></div>
      </div>
    </>
  );
}
