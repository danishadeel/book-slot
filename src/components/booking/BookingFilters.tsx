"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useTransition } from "react";
import { Form } from "react-bootstrap";
import { Select, type Option } from "@/components/ui/Select";
import { statusMeta } from "./StatusBadge";

const statuses: Option[] = [
  { value: "", label: "Any status" },
  ...Object.entries(statusMeta).map(([value, { label }]) => ({ value, label })),
];
const payments: Option[] = [
  { value: "", label: "Paid or not" },
  { value: "unpaid", label: "Unpaid" },
  { value: "paid", label: "Paid" },
];

/** Filters for everyone's bookings. They live in the URL, so a filtered list can be shared. */
export function BookingFilters({ from, to, courts }: { from: string; to: string; courts: Option[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [loading, startLoading] = useTransition();
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);

  const set = (name: string, value: string) => {
    const next = new URLSearchParams(window.location.search);
    next.delete("page");
    // An empty "from" means all dates; without it the list starts today.
    if (value || name === "from") next.set(name, value);
    else next.delete(name);
    startLoading(() => router.replace(`/bookings?${next}`, { scroll: false }));
  };

  const select = (name: string, label: string, options: Option[]) => (
    <div className="col-6 col-lg">
      <Form.Label htmlFor={name} className="small fw-semibold mb-1">{label}</Form.Label>
      <Select
        inputId={name}
        options={options}
        value={options.find((o) => o.value === (params.get(name) ?? "")) ?? options[0]}
        onChange={(o) => set(name, o?.value ?? "")}
      />
    </div>
  );
  const day = (name: string, label: string, value: string) => (
    <div className="col-6 col-lg">
      <Form.Label htmlFor={name} className="small fw-semibold mb-1">{label}</Form.Label>
      <Form.Control key={value} id={name} type="date" defaultValue={value} onChange={(e) => set(name, e.target.value)} />
    </div>
  );

  return (
    <div className="card" role="search" aria-label="Filter bookings" aria-busy={loading}>
      <div className="card-body row g-2">
        <div className="col-12 col-lg-3">
          <Form.Label htmlFor="q" className="small fw-semibold mb-1">Name or phone</Form.Label>
          <Form.Control
            id="q"
            type="search"
            maxLength={80}
            defaultValue={params.get("q") ?? ""}
            onChange={(e) => {
              const { value } = e.target;
              clearTimeout(typing.current);
              typing.current = setTimeout(() => set("q", value.trim()), 300);
            }}
          />
        </div>
        {day("from", "From", from)}
        {day("to", "To", to)}
        {select("court", "Court", [{ value: "", label: "All courts" }, ...courts])}
        {select("status", "Status", statuses)}
        {select("pay", "Payment", payments)}
      </div>
    </div>
  );
}
