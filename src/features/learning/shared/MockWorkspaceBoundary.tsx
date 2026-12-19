"use client";
import type { ReactNode } from "react";
import { useMe } from "@/entities/auth/auth.queries";
import { useSession } from "@/entities/auth/auth.session";
import { AuthenticatedUserProvider } from "@/features/auth/shared/AuthenticatedUserContext";
import { UnifiedMockEnvironment } from "./UnifiedMockEnvironment";
/** The sample workspace exists only for a signed-in account; logout destroys its private state. */
export function MockWorkspaceBoundary({ children }: { children: ReactNode }) {
  const me = useMe(),
    session = useSession();
  const user = session.signedIn ? me.data : undefined;
  if (!user) return children;
  return (
    <AuthenticatedUserProvider user={user}>
      <UnifiedMockEnvironment>{children}</UnifiedMockEnvironment>
    </AuthenticatedUserProvider>
  );
}
