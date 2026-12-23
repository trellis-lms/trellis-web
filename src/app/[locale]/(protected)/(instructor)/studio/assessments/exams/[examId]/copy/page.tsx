import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata } from "@/i18n/metadata";
import { isAssessmentMocked } from "@/mocks/domains";
import { LiveExamDetailPage } from "@/features/learning/studio/assessments/live/LiveExamDetailPage";
import type { Locale } from "@/i18n/routing";
import { ExamFromSavedBuilder } from "@/features/learning/studio/assessments/examText/ExamFromSavedBuilder";
import { EXAM_FROM_SAVED } from "@/features/learning/studio/assessments/examText/examStudio.constants";

export const generateMetadata = createLocalizedMetadata("examBuilder.fromSaved.copyPageTitle");

export default async function Page({ params }: { params: Promise<{ locale: Locale; examId: string }> }) {
  const { locale, examId } = await params;
  setRequestLocale(locale);
  if (!isAssessmentMocked()) return <LiveExamDetailPage examId={examId} />;
  return <ExamFromSavedBuilder examId={examId} mode={EXAM_FROM_SAVED.COPY} />;
}
