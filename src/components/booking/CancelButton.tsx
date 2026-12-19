"use client";

import { useTransition } from "react";
import { Spinner } from "react-bootstrap";
import toast from "react-hot-toast";
import { confirmDialog } from "@/lib/confirm";
import { cancelBooking } from "@/server/actions";

export function CancelButton({ id, summary }: { id: string; summary: string }) {
  const [pending, startTransition] = useTransition();

  const cancel = async () => {
    const { isConfirmed } = await confirmDialog.fire({
      title: "Cancel this booking?",
      text: `${summary}. Someone else will be able to book it.`,
      confirmButtonText: "Yes, cancel it",
      cancelButtonText: "Keep it",
    });
    if (!isConfirmed) return;
    startTransition(async () => {
      const { error } = await cancelBooking(id);
      if (error) toast.error(error);
      else toast.success("Booking cancelled");
    });
  };

  return (
    <button className="btn btn-outline-danger rounded-pill" disabled={pending} onClick={cancel}>
      {pending ? <Spinner size="sm" aria-label="Cancelling…" /> : "Cancel booking"}
    </button>
  );
}
