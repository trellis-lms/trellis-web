import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { createLocalizedMetadata } from "@/i18n/metadata";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import type { Locale } from "@/i18n/routing";
import { InstructorSubmissionPage } from "@/features/learning/studio/grading/InstructorSubmissionPage";
export const generateMetadata = createLocalizedMetadata("instructor.grading.title");
export default async function SubmissionRoute({
  params,
}: {
  params: Promise<{ locale: Locale; submissionId: string }>;
}) {
  const { locale, submissionId } = await params;
  setRequestLocale(locale);
  if (!mockedDomains().has(MOCK_DOMAIN.AUTH)) notFound();
  // This runtime preserves encoded revision separators in dynamic route params.
  let resourceId: string;
  try {
    resourceId = decodeURIComponent(submissionId);
  } catch {
    notFound();
  }
  return <InstructorSubmissionPage submissionId={resourceId} />;
}
