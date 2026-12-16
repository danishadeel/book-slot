"use client"; // Error boundaries must be Client Components

import Link from "next/link";
import { useEffect } from "react";
import { Card } from "react-bootstrap";
import { TriangleAlert } from "lucide-react";

export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Card>
      <Card.Body className="text-center py-5">
        <TriangleAlert size={40} className="text-warning mb-3" aria-hidden="true" />
        <h1 className="h4">Something went wrong</h1>
        <p className="text-muted-pc mb-4">The page couldn&apos;t load. Your bookings are safe. Try again in a moment.</p>
        <div className="d-flex justify-content-center gap-2">
          <button className="btn btn-primary rounded-pill px-4" onClick={() => retry()}>
            Try again
          </button>
          <Link href="/home" className="btn btn-light rounded-pill px-4">
            Go home
          </Link>
        </div>
      </Card.Body>
    </Card>
  );
}
