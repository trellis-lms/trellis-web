import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { ExamTextBuilderPage } from "@/features/learning/studio/assessments/examText/ExamTextBuilderPage";

export const generateMetadata = createLocalizedMetadata("examBuilder.title");

export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ExamTextBuilderPage />;
}
