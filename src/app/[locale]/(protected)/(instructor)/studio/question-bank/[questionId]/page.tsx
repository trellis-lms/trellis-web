import { setRequestLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { InstructorQuestionDetail } from "@/features/learning/studio/questions/InstructorQuestionDetail";
import type { Locale } from "@/i18n/routing";
type Props = { params: Promise<{ locale: Locale; questionId: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "instructor.questions" });
  return { title: t("detailTitle") };
}
export default async function QuestionRoute({ params }: Props) {
  const { locale, questionId } = await params;
  setRequestLocale(locale);
  if (!mockedDomains().has(MOCK_DOMAIN.AUTH)) notFound();
  let decodedId: string;
  try {
    decodedId = decodeURIComponent(questionId);
  } catch {
    notFound();
  }
  return <InstructorQuestionDetail questionId={decodedId} />;
}
