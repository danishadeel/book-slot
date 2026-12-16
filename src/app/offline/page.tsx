import type { Metadata } from "next";
import { WifiOff } from "lucide-react";

export const metadata: Metadata = { title: "Offline" };

// Shown by the service worker when a page can't load without a connection.
export default function Offline() {
  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center p-3">
      <div className="card w-100 text-center" style={{ maxWidth: "26rem" }}>
        <div className="card-body p-5">
          <WifiOff size={44} className="text-primary mb-3" aria-hidden="true" />
          <h1 className="h3">You&apos;re offline</h1>
          <p className="text-muted-pc mb-4">Court times change all the time, so bookings need a connection. Try again when you&apos;re back online.</p>
          <a href="/book" className="btn btn-primary rounded-pill px-4">Try again</a>
        </div>
      </div>
    </div>
  );
}
