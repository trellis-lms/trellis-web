"use client";

import type { ReactNode } from "react";
import { useAuthenticatedUser } from "@/features/auth/shared/AuthenticatedUserContext";
import { InstructorPreviewProvider } from "../studio/shared/preview/InstructorPreviewProvider";
import { LearnerPreviewProvider } from "../learner/shared/LearnerPreviewProvider";
import { WorkspaceNavigationProvider } from "./WorkspaceNavigation";

/** Remount keys for the instructor store: one before the session is known, one after. */
const STORE_SESSION = { GUEST: "guest", SIGNED_IN: "signed-in" } as const;

/** Load capability models together only after mock sign-in; transitions stay in their owning entities. */
export function UnifiedMockWorkspace({ children }: { children: ReactNode }) {
  const user = useAuthenticatedUser();
  return (
    <LearnerPreviewProvider>
      {/* The store reads the saved sample once, when it mounts. Mounted before the session was
          known, it would start from the seed and then save the seed over the user's sample, so it
          mounts again once the user is known. */}
      <InstructorPreviewProvider key={user ? STORE_SESSION.SIGNED_IN : STORE_SESSION.GUEST}>
        <WorkspaceNavigationProvider>{children}</WorkspaceNavigationProvider>
      </InstructorPreviewProvider>
    </LearnerPreviewProvider>
  );
}
