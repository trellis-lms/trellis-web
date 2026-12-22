import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { AssessmentAttemptReview } from "@/features/learning/studio/grading/AssessmentAttemptReview";
export const generateMetadata = createLocalizedMetadata("instructor.assessments.reviewAttempts");
export default async function Page({ params }: { params: Promise<{ locale: Locale; attemptId: string }> }) {
  const values = await params;
  setRequestLocale(values.locale);
  if (!mockedDomains().has(MOCK_DOMAIN.AUTH)) notFound();
  // Attempt ids carry ":" separators, which this runtime leaves encoded in route params.
  let attemptId: string;
  try {
    attemptId = decodeURIComponent(values.attemptId);
  } catch {
    notFound();
  }
  return <AssessmentAttemptReview attemptId={attemptId} />;
}
