import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata, NO_INDEX_METADATA } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { getLearningComponentMessages } from "@/features/learning/shared/LearningInternationalization";
import { ExamLinkPage } from "@/features/examLink/pages/ExamLinkPage";

export const generateMetadata = createLocalizedMetadata("examLink.meta.title", NO_INDEX_METADATA);

export default async function ExamLinkRoute({
  params,
}: {
  params: Promise<{ locale: Locale; code: string }>;
}) {
  const { locale, code } = await params;
  setRequestLocale(locale);
  return (
    <ExamLinkPage code={decodeURIComponent(code)} componentMessages={await getLearningComponentMessages()} />
  );
}
