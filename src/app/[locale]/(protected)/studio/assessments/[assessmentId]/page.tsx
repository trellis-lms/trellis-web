import { createLocalizedMetadata } from "@/i18n/metadata";
import { setRequestLocale } from "next-intl/server";
import { AssessmentAuthorPage } from "@/features/learning/studio/assessments/AssessmentAuthorPage";
import type { Locale } from "@/i18n/routing";

type PageProps = { params: Promise<{ locale: Locale; assessmentId: string }> };

export const generateMetadata = createLocalizedMetadata("instructor.questions.openAssessment");

export default async function AssessmentAuthorRoute({ params }: PageProps) {
  const { locale, assessmentId } = await params;
  setRequestLocale(locale);
  return <AssessmentAuthorPage assessmentId={assessmentId} />;
}
