import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { isRoundsMocked, mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("instructor.sessions.title");

export default function AssessmentSessionsLayout({ children }: { children: ReactNode }) {
  // The sample rounds are reachable only with a mock sign-in; the real ones need a real one.
  if (isRoundsMocked() && !mockedDomains().has(MOCK_DOMAIN.AUTH)) notFound();
  return children;
}
