import { Suspense } from "react";
import { redirect } from "next/navigation";
import { homeByRole } from "@/lib/nav";
import { requireUser } from "@/server/dal";

// After sign-in: send each role to its own start page.
export default function Home() {
  return (
    <Suspense>
      <RoleRedirect />
    </Suspense>
  );
}

async function RoleRedirect(): Promise<null> {
  const user = await requireUser();
  redirect(homeByRole[user.role]);
}
