import type { LucideIcon } from "lucide-react";

/** Placeholder for a screen that is planned for a later build phase. */
export function ComingSoon({ icon: Icon, title, phase, children }: { icon: LucideIcon; title: string; phase: number; children: React.ReactNode }) {
  return (
    <div className="coming-soon">
      <Icon size={40} className="text-primary mb-3" aria-hidden="true" />
      <h2 className="h5 text-body">{title}</h2>
      <p className="mb-1 mx-auto" style={{ maxWidth: "32rem" }}>{children}</p>
      <span className="badge rounded-pill text-bg-light mt-2">Coming in phase {phase}</span>
    </div>
  );
}
