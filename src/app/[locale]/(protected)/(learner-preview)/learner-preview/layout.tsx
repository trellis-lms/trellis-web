import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { getLearningComponentMessages } from "@/features/learning/shared/LearningInternationalization";
import { LearnerPreviewEnvironment } from "@/features/learning/learner/shared/LearnerPreviewEnvironment";
export default async function Layout({ children }: { children: ReactNode }) {
  if (!mockedDomains().has(MOCK_DOMAIN.AUTH)) notFound();
  return (
    <LearnerPreviewEnvironment messages={await getLearningComponentMessages()}>
      {children}
    </LearnerPreviewEnvironment>
  );
}
