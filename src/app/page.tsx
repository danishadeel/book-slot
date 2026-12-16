import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/ui/Logo";
import { connection } from "next/server";
import { CalendarCheck, Clock, MapPin, Smartphone } from "lucide-react";
import { CLUB_NAME, formatMinute12, formatMoney, WEEKDAYS_SHORT } from "@/lib/club";
import { getClubSettings, getCourts, getOpeningHours } from "@/server/queries";
import styles from "./home.module.scss";

// Public club page. The full design arrives in phase 6; this version already reads live courts and hours.
export default function ClubHome() {
  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <nav className={styles.nav}>
          <span className="d-flex align-items-center gap-2 fw-bold fs-5">
            <Logo size={36} /> {CLUB_NAME}
          </span>
          <Link href="/login" className="btn btn-outline-light rounded-pill px-4">Sign in</Link>
        </nav>
        <div className={styles.heroBody}>
          <h1 className={styles.title}>
            Book your <span>padel</span> court in a minute.
          </h1>
          <p className={styles.lead}>Pick a day, a time and how long you want to play. Pay at the club.</p>
          <div className="d-flex flex-wrap gap-2">
            <Link href="/book" className="btn btn-accent btn-lg rounded-pill px-4">Book a court</Link>
            <Link href="/register" className="btn btn-outline-light btn-lg rounded-pill px-4">Create an account</Link>
          </div>
          <ul className={styles.points}>
            <li><CalendarCheck size={18} aria-hidden="true" /> Every free court at a glance</li>
            <li><Clock size={18} aria-hidden="true" /> 60, 90 or 120 minutes</li>
            <li><Smartphone size={18} aria-hidden="true" /> Add it to your home screen</li>
          </ul>
        </div>
      </header>

      <main className="container py-5">
        <Suspense fallback={<div className="placeholder-glow"><span className="placeholder col-12 rounded-4" style={{ height: "12rem" }} /></div>}>
          <ClubInfo />
        </Suspense>
      </main>
      <footer className="text-center text-muted-pc small pb-4">© {CLUB_NAME}</footer>
    </div>
  );
}

async function ClubInfo() {
  await connection(); // live data: read at request time, never baked into the build
  const [courts, hours, settings] = await Promise.all([getCourts(), getOpeningHours(), getClubSettings()]);
  return (
    <div className="row g-4">
      <section className="col-lg-8" aria-labelledby="courts-h">
        <h2 id="courts-h" className="h4 mb-3">Our courts</h2>
        <div className="row g-3">
          {courts.map((c) => (
            <div key={c.id} className="col-sm-6">
              <div className="card h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-center">
                    <h3 className="h6 mb-0">{c.name}</h3>
                    <span className="badge rounded-pill text-bg-light">{c.kind === "indoor" ? "Indoor" : "Outdoor"}</span>
                  </div>
                  <p className="small text-muted-pc my-2">{c.description}</p>
                  <div className="small">From <b>{formatMoney(c.pricePerHour)}</b> / hour</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="col-lg-4" aria-labelledby="hours-h">
        <h2 id="hours-h" className="h4 mb-3">Opening hours</h2>
        <div className="card">
          <div className="card-body">
            <table className="table table-sm mb-0">
              <tbody>
                {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                  const h = hours[d];
                  return (
                    <tr key={d}>
                      <th scope="row" className="fw-semibold">{WEEKDAYS_SHORT[d]}</th>
                      <td className="text-end">
                        {!h || h.isClosed ? "Closed" : `${formatMinute12(h.openMinute)} – ${formatMinute12(h.closeMinute)}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {settings.address && (
              <p className="small text-muted-pc d-flex gap-2 mt-3 mb-0">
                <MapPin size={16} className="flex-shrink-0 mt-1" aria-hidden="true" /> {settings.address}
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
