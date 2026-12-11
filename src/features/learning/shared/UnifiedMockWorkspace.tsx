"use client";

import type { ReactNode } from "react";
import { InstructorPreviewProvider } from "../studio/shared/preview/InstructorPreviewProvider";
import { LearnerPreviewProvider } from "../learner/shared/LearnerPreviewProvider";
import { WorkspaceNavigationProvider } from "./WorkspaceNavigation";

/** Load capability models together only after mock sign-in; transitions stay in their owning entities. */
export function UnifiedMockWorkspace({ children }: { children: ReactNode }) {
  return (
    <LearnerPreviewProvider>
      <InstructorPreviewProvider>
        <WorkspaceNavigationProvider>{children}</WorkspaceNavigationProvider>
      </InstructorPreviewProvider>
    </LearnerPreviewProvider>
  );
}
