import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("instructor.sessions.title");

export default function AssessmentSessionsLayout({ children }: { children: ReactNode }) {
  if (!mockedDomains().has(MOCK_DOMAIN.AUTH)) notFound();
  return children;
}
