"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Role } from "@/lib/types";

export type SessionUser = {
  id: string;
  name: string;
  image: string | null;
  role: Role;
  subtitle: string;
};

const UserContext = createContext<SessionUser | null>(null);

export function UserProvider({ user, children }: { user: SessionUser; children: ReactNode }) {
  return <UserContext value={user}>{children}</UserContext>;
}

export function useUser() {
  const user = useContext(UserContext);
  if (!user) throw new Error("useUser must be used inside UserProvider");
  return user;
}
