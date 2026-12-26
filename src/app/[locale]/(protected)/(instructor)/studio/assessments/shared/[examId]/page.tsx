import { setRequestLocale } from "next-intl/server";
import { SharedExamPage } from "@/features/learning/studio/assessments/sharing/SharedExamPage";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";

export const generateMetadata = createLocalizedMetadata("examSharing.list.title");

export default async function Page({ params }: { params: Promise<{ locale: Locale; examId: string }> }) {
  const { locale, examId } = await params;
  setRequestLocale(locale);
  return <SharedExamPage examId={examId} />;
}
