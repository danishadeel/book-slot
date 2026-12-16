import type { Metadata } from "next";
import { BookingView } from "@/components/booking/BookingView";
import { PageHeader } from "@/components/ui/PageHeader";
import { formatMinute, formatMinute12, formatMoney } from "@/lib/club";
import { clubTime, clubToday, fmtDate, longDate } from "@/lib/dates";
import { cancelDeadline } from "@/lib/slots";
import { requireUser } from "@/server/dal";
import { getBookingDay } from "@/server/queries";

export const metadata: Metadata = { title: "Book a court" };
// Live, signed-in data: opening this page waits for the server.
export const instant = false;

export default async function BookPage({ searchParams }: PageProps<"/book">) {
  await requireUser();
  const params = await searchParams;
  const now = new Date();
  const { settings, courts, dates, date, length, rows } = await getBookingDay(
    { date: String(params.date), length: Number(params.len) },
    now,
  );
  const today = clubToday(now);

  return (
    <>
      <PageHeader title="Book a court" subtitle={`${longDate(date)} · pay at the club`} />
      <BookingView
        date={date}
        length={length}
        durations={settings.durations}
        days={dates.map((d) => ({
          date: d,
          // Before closing time after midnight, the club is still on yesterday's hours.
          top: d < today ? "Tonight" : d === today ? "Today" : fmtDate(d, { weekday: "short" }),
          bottom: fmtDate(d, { day: "numeric", month: "short" }),
          label: longDate(d),
        }))}
        courts={courts.map((c) => ({ id: c.id, name: c.name, kind: c.kind === "indoor" ? "Indoor" : "Outdoor" }))}
        rows={rows.map((r) => {
          const deadline = cancelDeadline(r.startsAt, settings.cancelCutoffHours);
          return {
            start: formatMinute(r.minute),
            time: formatMinute12(r.minute),
            endTime: clubTime(r.endsAt),
            day: longDate(clubToday(r.startsAt)),
            afterMidnight: r.minute >= 1440,
            cancelUntil: deadline > now ? `${longDate(clubToday(deadline))}, ${clubTime(deadline)}` : null,
            cells: r.cells.map((c) => ({ ...c, price: formatMoney(c.price), amount: c.price.toLocaleString("en") })),
          };
        })}
      />
    </>
  );
}
