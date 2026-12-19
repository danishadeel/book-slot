import type { BookingStatus } from "@/lib/types";

export const statusMeta: Record<BookingStatus, { label: string; className: string }> = {
  booked: { label: "Booked", className: "bg-primary-subtle text-primary-emphasis" },
  completed: { label: "Played", className: "bg-success-subtle text-success-emphasis" },
  cancelled: { label: "Cancelled", className: "bg-secondary-subtle text-secondary-emphasis" },
  no_show: { label: "No-show", className: "bg-danger-subtle text-danger-emphasis" },
};

/** A booked game that is over shows as played. */
export function StatusBadge({ status, endsAt, now }: { status: BookingStatus; endsAt: Date; now: Date }) {
  const { label, className } = statusMeta[status === "booked" && endsAt <= now ? "completed" : status];
  return <span className={`badge rounded-pill ${className}`}>{label}</span>;
}
