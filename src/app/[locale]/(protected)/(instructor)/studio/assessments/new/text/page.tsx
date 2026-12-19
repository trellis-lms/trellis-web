import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { ExamTextBuilderPage } from "@/features/learning/studio/assessments/examText/ExamTextBuilderPage";
import { sampleExamByKey } from "@/entities/learning/examText/examText.fixtures";
import { EXAM_SAMPLE_PARAM } from "@/shared/constants/routes/studio.routes";

export const generateMetadata = createLocalizedMetadata("examBuilder.title");

type PageProps = {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Page({ params, searchParams }: PageProps) {
  const { locale } = await params;
  const sample = (await searchParams)[EXAM_SAMPLE_PARAM];
  setRequestLocale(locale);
  const exam = sampleExamByKey(typeof sample === "string" ? sample : undefined);
  return <ExamTextBuilderPage initialExam={exam} />;
}
