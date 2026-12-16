import type { Metadata } from "next";
import { CalendarPlus, Moon, Sun } from "lucide-react";
import { ComingSoon } from "@/components/ui/ComingSoon";
import { PageHeader } from "@/components/ui/PageHeader";
import { formatMinute12, formatMoney } from "@/lib/club";
import { clubToday, longDate, weekdayOf } from "@/lib/dates";
import { requireUser } from "@/server/dal";
import { getCourts, getOpeningHours, getPriceBands } from "@/server/queries";

export const metadata: Metadata = { title: "Book a court" };

export default async function BookPage() {
  await requireUser();
  const today = clubToday();
  const [courts, hours, bands] = await Promise.all([getCourts(), getOpeningHours(), getPriceBands()]);
  const todayHours = hours[weekdayOf(today)];

  return (
    <>
      <PageHeader
        title="Book a court"
        subtitle={
          todayHours && !todayHours.isClosed
            ? `${longDate(today)} · open ${formatMinute12(todayHours.openMinute)} – ${formatMinute12(todayHours.closeMinute)}`
            : `${longDate(today)} · closed today`
        }
      />

      <div className="row g-3">
        {courts.map((c) => (
          <div key={c.id} className="col-sm-6 col-xl-3">
            <div className="card h-100">
              <div className="card-body">
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <h2 className="h5 mb-0">{c.name}</h2>
                  <span className={`badge rounded-pill ${c.kind === "indoor" ? "text-bg-primary" : "text-bg-light"}`}>
                    {c.kind === "indoor" ? <Moon size={12} aria-hidden="true" /> : <Sun size={12} aria-hidden="true" />}{" "}
                    {c.kind === "indoor" ? "Indoor" : "Outdoor"}
                  </span>
                </div>
                <p className="text-muted-pc small mb-3">{c.description}</p>
                <div className="fw-semibold">{formatMoney(c.pricePerHour)} <span className="text-muted-pc fw-normal small">/ hour</span></div>
                {bands
                  .filter((b) => b.prices[c.id] != null)
                  .map((b) => (
                    <div key={b.id} className="small text-muted-pc">
                      {b.label}: {formatMoney(b.prices[c.id]!)} / hour
                    </div>
                  ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      <ComingSoon icon={CalendarPlus} title="Pick a date, a length and a free time" phase={2}>
        A grid of every court and start time, with the price for your game. Choose one and it&apos;s booked.
      </ComingSoon>
    </>
  );
}
