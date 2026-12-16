import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { UserProvider } from "@/components/layout/UserProvider";
import { roleLabels } from "@/lib/nav";
import { requireUser } from "@/server/dal";

// Personalised, signed-in content: navigations wait on the server rather than being validated as instant.
export const instant = false;

export default function AppLayout({ children }: LayoutProps<"/">) {
  // The session is read per request, so everything under it streams in behind this boundary.
  return (
    <Suspense
      fallback={
        <div className="min-vh-100 d-flex align-items-center justify-content-center">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading…</span>
          </div>
        </div>
      }
    >
      <AuthedShell>{children}</AuthedShell>
    </Suspense>
  );
}

async function AuthedShell({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <UserProvider user={{ id: user.id, name: user.name, image: user.image, role: user.role, subtitle: roleLabels[user.role] }}>
      <AppShell>{children}</AppShell>
    </UserProvider>
  );
}
