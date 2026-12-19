import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { createLocalizedMetadata } from "@/i18n/metadata";
import { LearnerPreviewHome } from "@/features/learning/learner/home/LearnerPreviewHome";
export const generateMetadata = createLocalizedMetadata("learnerPractice.homeTitle");
export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  setRequestLocale((await params).locale);
  return <LearnerPreviewHome />;
}
