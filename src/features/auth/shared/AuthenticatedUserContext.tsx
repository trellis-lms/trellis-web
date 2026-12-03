"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { AuthUser } from "@/entities/auth/auth.types";

const AuthenticatedUserContext = createContext<AuthUser | undefined>(undefined);

/** Read-through view of RequireAuth's useMe result; React Query remains the owner of this data. */
export function AuthenticatedUserProvider({ user, children }: { user?: AuthUser; children: ReactNode }) {
  return <AuthenticatedUserContext.Provider value={user}>{children}</AuthenticatedUserContext.Provider>;
}
export function useAuthenticatedUser(): AuthUser | undefined {
  return useContext(AuthenticatedUserContext);
}
