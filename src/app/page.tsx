import Link from "next/link";
import { cache, Suspense } from "react";
import { connection } from "next/server";
import {
  ArrowRight, ArrowUpRight, CalendarCheck, ChevronDown, Clock, House, LayoutGrid, LogIn, Mail, MapPin, MessageCircle,
  Moon, Phone, Sparkles, Sun, Wallet, Zap,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { CLUB_NAME, CURRENCY, formatMinute12, formatMoney, formatWeekdays, WEEKDAYS_SHORT } from "@/lib/club";
import { weekdayOf } from "@/lib/dates";
import { currentClubDay } from "@/lib/slots";
import { getClubSettings, getCourts, getOpeningHours, getPriceBands } from "@/server/queries";
import s from "./home.module.scss";

// Live data, read once per request and shared by the hero and the sections below it.
const loadClub = cache(async () => {
  await connection(); // read at request time, never baked into the build
  const [courts, hours, bands, settings] = await Promise.all([getCourts(), getOpeningHours(), getPriceBands(), getClubSettings()]);
  return { courts, hours, bands, settings };
});
type Club = Awaited<ReturnType<typeof loadClub>>;

const hoursText = (h: Club["hours"][number]) => (!h || h.isClosed ? "Closed" : `${formatMinute12(h.openMinute)} – ${formatMinute12(h.closeMinute)}`);

/** "7 am – 2 am" when every day has the same hours, else null. */
function dailyHours(hours: Club["hours"]) {
  const texts = new Set(hours.map(hoursText));
  return texts.size === 1 && !texts.has("Closed") ? hoursText(hours[0]) : null;
}

/** The lowest hourly price a court can have: its base price or any price band's. */
function lowestPrice(club: Club, courtId: string) {
  const court = club.courts.find((c) => c.id === courtId)!;
  return Math.min(court.pricePerHour, ...club.bands.map((b) => b.prices[courtId] ?? court.pricePerHour));
}

export default function ClubHome() {
  return (
    <div className="min-vh-100">
      <header className={s.header}>
        <div className={s.headerInner}>
          <Link href="/" className={`${s.brand} font-display`}>
            <Logo size={40} /> <span>{CLUB_NAME}</span>
          </Link>
          <nav className={`${s.links} d-none d-lg-flex`} aria-label="Sections">
            <a href="#courts">Courts</a>
            <a href="#prices">Prices</a>
            <a href="#hours">Hours</a>
            <a href="#location">Location</a>
          </nav>
          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            <span className="d-none d-sm-inline-flex"><ThemeToggle onDark /></span>
            <Link href="/login" className="btn btn-outline-light rounded-pill px-3 d-inline-flex align-items-center gap-2" aria-label="Sign in">
              <LogIn size={16} aria-hidden="true" /> <span className="d-none d-md-inline">Sign in</span>
            </Link>
            <Link href="/book" className="btn btn-accent rounded-pill px-3 d-inline-flex align-items-center gap-1 fw-bold">
              Book<span className="d-none d-md-inline">&nbsp;a court</span> <ArrowUpRight size={16} strokeWidth={2.5} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className={`pc-hero ${s.hero}`} aria-labelledby="hero-h">
          <div className={`${s.wrap} row g-5 align-items-center mx-auto`}>
            <div className="col-lg-7">
              <span className={`${s.pill} ${s.pillGlass}`}>
                <span className={s.dot} aria-hidden="true" /> Book online · Pay at the club
              </span>
              <h1 id="hero-h" className={`font-display ${s.title}`}>
                Your court.<br />
                <span className={s.gradient}>Booked in</span><br />
                a minute.
              </h1>
              <p className={s.lead}>
                Pick a day, a time and how long you want to play: 60, 90 or 120 minutes.{" "}
                <strong>Pay at the club</strong>, no card needed online.
              </p>
              <div className="d-flex flex-wrap gap-3 mt-4">
                <Link href="/book" className="btn btn-accent btn-lg rounded-pill px-4 py-3 fw-bold text-uppercase d-inline-flex align-items-center gap-2">
                  Book a court <CalendarCheck size={20} strokeWidth={2.5} aria-hidden="true" />
                </Link>
                <a href="#courts" className="btn btn-outline-light btn-lg rounded-pill px-4 py-3 fw-bold text-uppercase d-inline-flex align-items-center gap-2">
                  See the courts <ChevronDown size={18} aria-hidden="true" />
                </a>
              </div>
              <Suspense fallback={<div className={s.stats} style={{ height: "4.75rem" }} />}>
                <HeroStats />
              </Suspense>
            </div>
            <div className="col-lg-5">
              <Suspense fallback={<div className={s.glass} style={{ minHeight: "22rem" }} />}>
                <TodayCard />
              </Suspense>
            </div>
          </div>
        </section>

        <Suspense fallback={<SectionsSkeleton />}>
          <ClubSections />
        </Suspense>
      </main>

      <footer className={s.footer}>
        <div className={`${s.wrap} d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2`}>
          <span className="font-display fs-5 text-white">{CLUB_NAME}</span>
          <span>Book online, pay at the club.</span>
        </div>
      </footer>
    </div>
  );
}

async function HeroStats() {
  const club = await loadClub();
  const indoor = club.courts.filter((c) => c.kind === "indoor").length;
  const daily = dailyHours(club.hours);
  return (
    <div className={s.stats}>
      <div>
        <strong className="font-display" style={{ color: "var(--pc-accent)" }}>{club.courts.length} courts</strong>
        <small>Ready to book</small>
      </div>
      <div>
        <strong className="font-display" style={{ color: "var(--pc-sky)" }}>{indoor} in / {club.courts.length - indoor} out</strong>
        <small>Indoor and outdoor</small>
      </div>
      <div>
        <strong className="font-display" style={{ color: "var(--pc-orange)" }}>{daily ? daily.replace(/ /g, "") : "7 days"}</strong>
        <small>{daily ? "Open every day" : "See opening hours"}</small>
      </div>
      <div>
        <strong className="font-display text-white">{club.settings.bookingWindowDays} days</strong>
        <small>Book ahead</small>
      </div>
    </div>
  );
}

async function TodayCard() {
  const club = await loadClub();
  const today = club.hours[weekdayOf(currentClubDay(new Date(), club.hours))];
  const from = Math.min(...club.courts.map((c) => lowestPrice(club, c.id)));
  return (
    <div className={s.glass}>
      <div className="d-flex align-items-start justify-content-between mb-4">
        <div>
          <span className={`${s.pill} p-0`} style={{ color: "var(--pc-accent)" }}>Today at the club</span>
          <h2 className="font-display h1 text-white mb-0 mt-1">Game on</h2>
        </div>
        <span className={s.tile} style={{ background: "var(--pc-orange)", color: "var(--pc-navy)", width: "3rem", height: "3rem" }}>
          <Zap size={24} aria-hidden="true" />
        </span>
      </div>
      <div className="d-flex flex-column gap-2 mb-4">
        <div className={s.statusRow}>
          <span className={s.tile} style={{ background: "rgba(56,189,248,.2)", color: "var(--pc-sky)" }}><LayoutGrid size={20} aria-hidden="true" /></span>
          <div><small>Courts</small><b>{club.courts.length} courts to book</b></div>
        </div>
        <div className={s.statusRow}>
          <span className={s.tile} style={{ background: "rgba(255,107,0,.2)", color: "var(--pc-orange)" }}><Clock size={20} aria-hidden="true" /></span>
          <div><small>Open today</small><b>{hoursText(today)}</b></div>
        </div>
        {club.courts.length > 0 && (
          <div className={`${s.statusRow} ${s.statusRowLime}`}>
            <span className={s.tile} style={{ background: "var(--pc-accent)", color: "var(--pc-navy)" }}><Sparkles size={20} aria-hidden="true" /></span>
            <div className="flex-grow-1"><small>Prices from</small><b>per hour</b></div>
            <span className="font-display fs-3" style={{ color: "var(--pc-accent)", textTransform: "none" }}>{formatMoney(from)}</span>
          </div>
        )}
      </div>
      <Link href="/book" className="btn btn-accent w-100 rounded-pill py-3 fw-bold text-uppercase d-flex align-items-center justify-content-center gap-2">
        See free courts <ArrowRight size={18} strokeWidth={3} aria-hidden="true" />
      </Link>
      <p className="text-center small mt-3 mb-0" style={{ color: "#94a3b8" }}>
        Cancel up to {club.settings.cancelCutoffHours} hours before the start · Pay at the desk
      </p>
    </div>
  );
}

const BAND_LOOKS = [s.bandNavy, s.bandOrange];

async function ClubSections() {
  const club = await loadClub();
  const { courts, bands, hours, settings } = club;
  const daily = dailyHours(hours);
  const pastMidnight = hours.some((h) => h && !h.isClosed && h.closeMinute > 1440);

  return (
    <>
      {/* Courts */}
      <section id="courts" className={s.section} aria-labelledby="courts-h">
        <div className={s.wrap}>
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-3 mb-5">
            <div>
              <span className={s.pill} style={{ background: "var(--pc-navy)", color: "var(--pc-accent)" }}>Our courts</span>
              <h2 id="courts-h" className={`font-display ${s.sectionTitle}`}>
                {courts.length} courts, <span style={{ color: "var(--bs-link-color)" }}>your pick</span>
              </h2>
            </div>
            {settings.about && <p className="text-muted-pc mb-0" style={{ maxWidth: "28rem" }}>{settings.about}</p>}
          </div>
          <div className="row g-4">
            {courts.map((c) => (
              <div key={c.id} className="col-md-6 col-xl-3">
                <article className={s.court}>
                  <div className={`${s.courtBanner} ${c.kind === "indoor" ? s.indoor : s.outdoor}`}>
                    <div className="d-flex justify-content-between align-items-center">
                      <span className={s.pill} style={{ background: c.kind === "indoor" ? "var(--pc-sky)" : "var(--pc-accent)", color: "var(--pc-navy)", padding: ".25rem .75rem" }}>
                        {c.kind === "indoor" ? "Indoor" : "Outdoor"}
                      </span>
                      {c.kind === "indoor" ? <House size={20} aria-hidden="true" /> : <Sun size={20} aria-hidden="true" />}
                    </div>
                    <h3 className="font-display display-6 mb-0 text-white">{c.name}</h3>
                  </div>
                  {c.description && <p className="small text-muted-pc">{c.description}</p>}
                  <div className="mt-auto">
                    <small className="text-muted-pc">From</small>
                    <div className={`font-display ${s.price}`}>{formatMoney(lowestPrice(club, c.id))}<small> / hour</small></div>
                    <Link href="/book" className={`btn w-100 rounded-pill mt-3 ${s.strongBtn} d-flex align-items-center justify-content-center gap-2`}>
                      Check free times <ArrowUpRight size={16} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Prices */}
      <section id="prices" className={s.section} style={{ background: "var(--pc-surface)" }} aria-labelledby="prices-h">
        <div className={s.wrap}>
          <div className="text-center mx-auto mb-5" style={{ maxWidth: "40rem" }}>
            <span className={s.pill} style={{ background: "var(--pc-accent)", color: "var(--pc-navy)" }}>Prices in {CURRENCY}</span>
            <h2 id="prices-h" className={`font-display ${s.sectionTitle}`}>
              Play at your <span style={{ color: "var(--bs-link-color)" }}>pace & price</span>
            </h2>
            <p className="text-muted-pc mt-3 mb-0">Hourly prices. A game that runs into another price band pays each band for its own minutes.</p>
          </div>
          <div className="row g-4 justify-content-center">
            <div className="col-md-6 col-lg-4">
              <PriceCard look={s.bandPlain} tag="Standard" title="Any other time" when="Outside the bands" rows={courts.map((c) => [c.name, c.pricePerHour])} />
            </div>
            {bands.map((b, i) => (
              <div key={b.id} className="col-md-6 col-lg-4">
                <PriceCard
                  look={BAND_LOOKS[i % BAND_LOOKS.length]}
                  tag="Price band"
                  title={b.label}
                  when={`${formatWeekdays(b.weekdays)} · ${formatMinute12(b.startMinute)} – ${formatMinute12(b.endMinute)}`}
                  rows={courts.map((c) => [c.name, b.prices[c.id] ?? c.pricePerHour])}
                />
              </div>
            ))}
          </div>
          <div className="mt-4 p-3 p-sm-4 rounded-4 d-flex align-items-center gap-3" style={{ background: "var(--bs-tertiary-bg)" }}>
            <span className={s.tile} style={{ background: "var(--pc-navy)", color: "var(--pc-accent)" }}><Wallet size={20} aria-hidden="true" /></span>
            <p className="mb-0 small">
              <b>No online payment.</b> Pay at the club by cash, card or bank transfer.
            </p>
          </div>
        </div>
      </section>

      {/* Hours */}
      <section id="hours" className={`pc-hero ${s.section}`} aria-labelledby="hours-h">
        <div className={`${s.wrap} row g-5 align-items-center mx-auto`}>
          <div className="col-lg-5">
            <span className={s.pill} style={{ background: "rgba(56,189,248,.2)", color: "var(--pc-sky)" }}>Opening hours</span>
            <h2 id="hours-h" className={`font-display ${s.sectionTitle}`}>
              {daily ? <>Open daily<br /><span style={{ color: "var(--pc-accent)" }}>{daily}</span></> : "When we're open"}
            </h2>
          </div>
          <div className="col-lg-7 d-flex flex-column gap-3">
            <div className={s.glassCard}>
              <ul className={s.hours}>
                {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                  <li key={d}><b>{WEEKDAYS_SHORT[d]}</b><span style={{ color: "#cbd5e1" }}>{hoursText(hours[d])}</span></li>
                ))}
              </ul>
            </div>
            {pastMidnight && (
              <div className={`${s.glassCard} d-flex gap-3`}>
                <span className={s.tile} style={{ background: "var(--pc-accent)", color: "var(--pc-navy)", width: "3rem", height: "3rem" }}><Moon size={22} aria-hidden="true" /></span>
                <div>
                  <h3 className="font-display h3 text-white">Late games</h3>
                  <p className="mb-0" style={{ color: "#cbd5e1" }}>
                    Games after midnight belong to the evening they started: 1 am on Friday night is on Friday&apos;s booking page.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Location and contact */}
      <section id="location" className={s.section} aria-labelledby="location-h">
        <div className={s.wrap}>
          <div className="row g-4">
            <div className="col-lg-5">
              <div className={s.contact}>
                <span className={s.pill} style={{ background: "var(--pc-orange)", color: "var(--pc-navy)" }}>Find us</span>
                <h2 id="location-h" className="font-display display-5 mt-3">Visit {CLUB_NAME}</h2>
                <div className="d-flex flex-column gap-3 mt-4">
                  {settings.address && (
                    <div className={s.contactRow}><span className={s.tile}><MapPin size={20} aria-hidden="true" /></span><div><small>Address</small><b>{settings.address}</b></div></div>
                  )}
                  {settings.phone && (
                    <div className={s.contactRow}><span className={s.tile}><Phone size={20} aria-hidden="true" /></span><div><small>Phone</small><a href={`tel:${settings.phone.replace(/\s/g, "")}`} className="fw-bold">{settings.phone}</a></div></div>
                  )}
                  {settings.whatsapp && (
                    <div className={s.contactRow}><span className={s.tile}><MessageCircle size={20} aria-hidden="true" /></span><div><small>WhatsApp</small><b>{settings.whatsapp}</b></div></div>
                  )}
                  {settings.email && (
                    <div className={s.contactRow}><span className={s.tile}><Mail size={20} aria-hidden="true" /></span><div><small>Email</small><a href={`mailto:${settings.email}`} className="fw-bold">{settings.email}</a></div></div>
                  )}
                </div>
              </div>
            </div>
            <div className="col-lg-7">
              <div className={`pc-hero ${s.map}`}>
                <div>
                  <div className={s.pin}><MapPin size={30} strokeWidth={2.5} aria-hidden="true" /></div>
                  <div className="font-display fs-3">{CLUB_NAME}</div>
                  <div className="small mb-3" style={{ color: "var(--pc-accent)" }}>{courts.length} courts · {daily ? `Open daily ${daily}` : "Open 7 days"}</div>
                  {settings.address && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.address)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline-light rounded-pill px-4"
                    >
                      Get directions <ArrowUpRight size={16} aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className={s.cta}>
            <span className={s.pill} style={{ background: "var(--pc-navy)", color: "#fff" }}>Book online</span>
            <h2 className="font-display mt-3">Ready to hit the court?</h2>
            <p className="fs-5 fw-medium mx-auto" style={{ maxWidth: "34rem", opacity: 0.85 }}>
              See every free time on all {courts.length} courts and book your next game.
            </p>
            <div className="d-flex flex-wrap justify-content-center gap-3 mt-4">
              <Link href="/book" className={`btn btn-lg rounded-pill px-4 py-3 fw-bold text-uppercase d-inline-flex align-items-center gap-2 ${s.ctaButton}`}>
                Book a court now <ArrowUpRight size={20} strokeWidth={2.5} aria-hidden="true" />
              </Link>
              <Link href="/register" className="btn btn-outline-dark btn-lg rounded-pill px-4 py-3 fw-bold text-uppercase">
                Create an account
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function PriceCard({ look, tag, title, when, rows }: { look: string; tag: string; title: string; when: string; rows: [string, number][] }) {
  return (
    <div className={`${s.band} ${look}`}>
      <span className={s.pill} style={{ background: "rgba(127,127,127,.18)", alignSelf: "flex-start", padding: ".25rem .75rem" }}>{tag}</span>
      <h3 className="font-display h1 mt-3 mb-1">{title}</h3>
      <p className="small fw-medium mb-4" style={{ opacity: 0.8 }}>{when}</p>
      <div className="d-flex flex-column gap-2">
        {rows.map(([name, price]) => (
          <div key={name} className={s.bandRow}><span>{name}</span><span>{formatMoney(price)}<small className="fs-6"> /h</small></span></div>
        ))}
      </div>
    </div>
  );
}

function SectionsSkeleton() {
  return (
    <div className={`${s.wrap} ${s.section} placeholder-glow`} aria-hidden="true">
      <span className="placeholder col-6 rounded-4 mb-4" style={{ height: "3rem" }} />
      <span className="placeholder col-12 rounded-4" style={{ height: "18rem" }} />
    </div>
  );
}
