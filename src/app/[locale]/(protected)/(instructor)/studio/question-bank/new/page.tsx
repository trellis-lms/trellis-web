import { setRequestLocale, getTranslations } from "next-intl/server";
import { NewQuestionSwitch } from "@/features/learning/studio/questions/live/QuestionRouteSwitch";
import type { Locale } from "@/i18n/routing";
type Props = { params: Promise<{ locale: Locale }> };
export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "instructor.questions" });
  return { title: t("createTitle") };
}
export default async function QuestionRoute({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <NewQuestionSwitch />;
}
