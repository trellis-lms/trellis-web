import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { ExamDetailPage } from "@/features/learning/studio/assessments/detail/ExamDetailPage";

export const generateMetadata = createLocalizedMetadata("instructor.exams.title");

export default async function Page({ params }: { params: Promise<{ locale: Locale; examId: string }> }) {
  const { locale, examId } = await params;
  setRequestLocale(locale);
  return <ExamDetailPage examId={examId} />;
}
