import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/Logo";
import { CalendarCheck, Clock, Smartphone } from "lucide-react";
import { CLUB_NAME } from "@/lib/club";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-vh-100 d-flex p-3 gap-3">
      <div
        className="pc-hero d-none d-lg-flex flex-column justify-content-between rounded-5 p-5"
        style={{ width: "42%" }}
      >
        <Link href="/" className="font-display d-flex align-items-center gap-2 fs-2 text-white text-decoration-none">
          <Logo size={40} /> {CLUB_NAME}
        </Link>
        <div>
          <h1 className="font-display display-3 mb-4">
            Your court, <span style={{ color: "var(--pc-accent)" }}>booked in a minute.</span>
          </h1>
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

      <div className="flex-grow-1 d-flex flex-column align-items-center justify-content-center gap-4 position-relative">
        <div className="position-absolute top-0 end-0">
          <ThemeToggle />
        </div>
        <Link href="/" className="font-display d-flex d-lg-none align-items-center gap-2 fs-3 text-decoration-none" style={{ color: "var(--pc-ink)" }}>
          <Logo size={36} /> {CLUB_NAME}
        </Link>
        <div className="card w-100" style={{ maxWidth: "26rem" }}>
          <div className="card-body p-4 p-md-5">{children}</div>
        </div>
      </div>
    </div>
  );
}
