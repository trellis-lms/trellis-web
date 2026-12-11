import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { AssessmentResponsePreview } from "@/features/learning/studio/assessments/AssessmentResponsePreview";
export const generateMetadata = createLocalizedMetadata("instructor.assessments.preview");
export default async function Page({
  params,
}: {
  params: Promise<{ locale: Locale; assessmentId: string }>;
}) {
  const values = await params;
  setRequestLocale(values.locale);
  if (!mockedDomains().has(MOCK_DOMAIN.AUTH)) notFound();
  return <AssessmentResponsePreview assessmentId={values.assessmentId} />;
}
