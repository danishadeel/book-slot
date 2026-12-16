export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="d-flex flex-wrap align-items-end justify-content-between gap-3">
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="text-muted-pc mb-0 mt-1">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}
