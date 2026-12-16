import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { user as userTable, type Role } from "@/db/schema";
import { auth } from "@/lib/auth";
import { homeByRole } from "@/lib/nav";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  image: string | null;
  role: Role;
};

/** Signed-in user or null. Deduplicated per request. Reads cookies, so call it inside <Suspense>. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  // Read role and status from the database, not the 5-minute cookie cache,
  // so a switched-off account or a role change takes effect at once.
  const [u] = await db
    .select({
      id: userTable.id,
      name: userTable.name,
      email: userTable.email,
      phone: userTable.phone,
      image: userTable.image,
      role: userTable.role,
      isActive: userTable.isActive,
    })
    .from(userTable)
    .where(eq(userTable.id, session.user.id));
  if (!u?.isActive) return null;
  return { id: u.id, name: u.name, email: u.email, phone: u.phone, image: u.image, role: u.role };
});

/** Signed-in user, or redirect to /login. With roles, other roles are sent to their own home page. */
export async function requireUser(...roles: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (roles.length && !roles.includes(user.role)) redirect(homeByRole[user.role]);
  return user;
}
