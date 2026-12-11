import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { InstructorPreviewEnvironment } from "@/features/learning/studio/shared/preview/InstructorPreviewEnvironment";
import { getLearningComponentMessages } from "@/features/learning/shared/LearningInternationalization";
import type { ReactNode } from "react";
import { SHELL_ROLES } from "@/entities/learning/learning.constants";
import { LearningShell } from "@/features/learning/shell/LearningShell";

/** Every instructor screen shares one frame. */
export default async function StudioLayout({ children }: { children: ReactNode }) {
  const content = mockedDomains().has(MOCK_DOMAIN.AUTH) ? (
    <InstructorPreviewEnvironment messages={await getLearningComponentMessages()}>
      {children}
    </InstructorPreviewEnvironment>
  ) : (
    children
  );
  return (
    <LearningShell role={SHELL_ROLES.INSTRUCTOR} instructorPreview={mockedDomains().has(MOCK_DOMAIN.AUTH)}>
      {content}
    </LearningShell>
  );
}
