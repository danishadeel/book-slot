"use client";

import { useTransition } from "react";
import { Spinner } from "react-bootstrap";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import { cancelBooking } from "@/server/actions";

export function CancelButton({ id, summary }: { id: string; summary: string }) {
  const [pending, startTransition] = useTransition();

  const cancel = async () => {
    const { isConfirmed } = await Swal.fire({
      icon: "warning",
      title: "Cancel this booking?",
      text: `${summary}. Someone else will be able to book it.`,
      showCancelButton: true,
      confirmButtonText: "Yes, cancel it",
      cancelButtonText: "Keep it",
      buttonsStyling: false,
      customClass: {
        confirmButton: "btn btn-danger rounded-pill px-4 mx-1",
        cancelButton: "btn btn-light rounded-pill px-4 mx-1",
      },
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
