// Shown instantly while a signed-in page loads its data.
// Plain Bootstrap placeholder classes: this is a Server Component, so no react-bootstrap hooks here.
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="placeholder-glow mb-4">
        <span className="placeholder col-4 col-md-3 rounded-3" style={{ height: "2.25rem" }} />
      </div>
      <div className="row g-4">
        <div className="col-xl-8">
          <div className="card">
            <div className="card-body placeholder-glow d-flex flex-column gap-3">
              <span className="placeholder col-3 rounded-3" />
              {Array.from({ length: 6 }, (_, i) => (
                <span key={i} className="placeholder col-12 rounded-4" style={{ height: "3.25rem" }} />
              ))}
            </div>
          </div>
        </div>
        <div className="col-xl-4">
          <div className="card">
            <div className="card-body placeholder-glow d-flex flex-column gap-3">
              <span className="placeholder col-5 rounded-3" />
              <span className="placeholder col-12 rounded-4" style={{ height: "10rem" }} />
              <span className="placeholder col-8 rounded-3" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
