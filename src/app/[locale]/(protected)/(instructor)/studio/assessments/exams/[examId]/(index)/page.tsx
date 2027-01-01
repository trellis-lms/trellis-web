import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata } from "@/i18n/metadata";
import { ExamDetailSwitch } from "@/features/learning/studio/assessments/live/ExamDetailSwitch";
import type { Locale } from "@/i18n/routing";

export const generateMetadata = createLocalizedMetadata("instructor.exams.title");

export default async function Page({ params }: { params: Promise<{ locale: Locale; examId: string }> }) {
  const { locale, examId } = await params;
  setRequestLocale(locale);
  return <ExamDetailSwitch examId={examId} />;
}
