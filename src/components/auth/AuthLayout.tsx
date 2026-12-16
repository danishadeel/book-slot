import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/Logo";
import { CalendarCheck, Clock, Smartphone } from "lucide-react";
import { CLUB_NAME } from "@/lib/club";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-vh-100 d-flex p-3 gap-3">
      <div
        className="d-none d-lg-flex flex-column justify-content-between rounded-5 p-5 text-white"
        style={{ width: "42%", background: "radial-gradient(120% 80% at 0% 0%, #1f5fbf 0%, #0c1b2e 60%)" }}
      >
        <Link href="/" className="d-flex align-items-center gap-2 fs-4 fw-bold text-white text-decoration-none">
          <Logo size={40} /> {CLUB_NAME}
        </Link>
        <div>
          <h1 className="display-5 fw-semibold mb-4">Your court, booked in a minute.</h1>
          <ul className="list-unstyled d-flex flex-column gap-3 mb-0" style={{ color: "rgba(255,255,255,.8)" }}>
            <li className="d-flex gap-3 align-items-center">
              <CalendarCheck style={{ color: "var(--pc-accent)" }} aria-hidden="true" /> See every free court and time at a glance
            </li>
            <li className="d-flex gap-3 align-items-center">
              <Clock style={{ color: "var(--pc-accent)" }} aria-hidden="true" /> Play 60, 90 or 120 minutes
            </li>
            <li className="d-flex gap-3 align-items-center">
              <Smartphone style={{ color: "var(--pc-accent)" }} aria-hidden="true" /> Add the app to your phone&apos;s home screen
            </li>
          </ul>
        </div>
        <small style={{ color: "rgba(255,255,255,.7)" }}>© {CLUB_NAME}</small>
      </div>

      <div className="flex-grow-1 d-flex flex-column align-items-center justify-content-center gap-4">
        <Link href="/" className="d-flex d-lg-none align-items-center gap-2 fs-5 fw-bold text-decoration-none" style={{ color: "var(--pc-navy)" }}>
          <Logo size={36} /> {CLUB_NAME}
        </Link>
        <div className="card w-100" style={{ maxWidth: "26rem" }}>
          <div className="card-body p-4 p-md-5">{children}</div>
        </div>
      </div>
    </div>
  );
}
