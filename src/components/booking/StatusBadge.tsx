import type { BookingStatus } from "@/lib/types";

const statusMeta: Record<BookingStatus, { label: string; className: string }> = {
  booked: { label: "Booked", className: "bg-primary-subtle text-primary-emphasis" },
  completed: { label: "Completed", className: "bg-success-subtle text-success-emphasis" },
  cancelled: { label: "Cancelled", className: "bg-secondary-subtle text-secondary-emphasis" },
  no_show: { label: "No-show", className: "bg-danger-subtle text-danger-emphasis" },
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  const { label, className } = statusMeta[status];
  return <span className={`badge rounded-pill ${className}`}>{label}</span>;
}
