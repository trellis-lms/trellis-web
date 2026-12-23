import { createLocalizedMetadata } from "@/i18n/metadata";
import { setRequestLocale } from "next-intl/server";
import { QuestionBankPage } from "@/features/learning/studio/questions/QuestionBankPage";
import type { Locale } from "@/i18n/routing";
import { isAssessmentMocked } from "@/mocks/domains";
import { LiveQuestionBankPage } from "@/features/learning/studio/questions/live/LiveQuestionBankPage";

type PageProps = { params: Promise<{ locale: Locale }> };

export const generateMetadata = createLocalizedMetadata("instructor.questions.title");

export default async function QuestionBankRoute({ params }: PageProps) {
  setRequestLocale((await params).locale);
  return isAssessmentMocked() ? <QuestionBankPage /> : <LiveQuestionBankPage />;
}
