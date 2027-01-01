import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { WordListPage } from "@/features/learning/learner/review/words/WordListPage";

export const generateMetadata = createLocalizedMetadata("learnerReview.wordList.metaTitle");

export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  setRequestLocale((await params).locale);
  return <WordListPage />;
}
