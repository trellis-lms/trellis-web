"use client";
import type { ReactNode } from "react";
import { useMe } from "@/entities/auth/auth.queries";
import { useSession } from "@/entities/auth/auth.session";
import { usePathname } from "@/i18n/navigation";
import { AuthenticatedUserProvider } from "@/features/auth/shared/AuthenticatedUserContext";
import { UnifiedMockEnvironment } from "./UnifiedMockEnvironment";
import { STUDY_PACK_ROUTES } from "@/shared/constants/routes/studyPack.routes";
/** Keep the account-keyed model alive across a public share preview; logout still destroys private state. */
export function MockWorkspaceBoundary({ children }: { children: ReactNode }) {
  const me = useMe(),
    session = useSession(),
    pathname = usePathname();
  const user = session.signedIn ? me.data : undefined;
  if (!user && !pathname.startsWith(STUDY_PACK_ROUTES.sharedRoot)) return children;
  return (
    <AuthenticatedUserProvider user={user}>
      <UnifiedMockEnvironment allowGuest>{children}</UnifiedMockEnvironment>
    </AuthenticatedUserProvider>
  );
}
