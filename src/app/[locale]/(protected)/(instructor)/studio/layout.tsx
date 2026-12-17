import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { InstructorPreviewEnvironment } from "@/features/learning/studio/shared/preview/InstructorPreviewEnvironment";
import { getLearningComponentMessages } from "@/features/learning/shared/LearningInternationalization";
import type { ReactNode } from "react";

/** The frame comes from the instructor area's layout; this adds the sample-data environment. */
export default async function StudioLayout({ children }: { children: ReactNode }) {
  return mockedDomains().has(MOCK_DOMAIN.AUTH) ? (
    <InstructorPreviewEnvironment messages={await getLearningComponentMessages()}>
      {children}
    </InstructorPreviewEnvironment>
  ) : (
    children
  );
}
