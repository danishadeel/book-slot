import Link from "next/link";
import { SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center p-3">
      <div className="card w-100 text-center" style={{ maxWidth: "28rem" }}>
        <div className="card-body p-5">
          <SearchX size={44} className="text-primary mb-3" aria-hidden="true" />
          <h1 className="h3">Page not found</h1>
          <p className="text-muted-pc mb-4">It may have been moved, or you may not have access to it.</p>
          <Link href="/" className="btn btn-primary rounded-pill px-4">Back to the club</Link>
        </div>
      </div>
    </div>
  );
}
