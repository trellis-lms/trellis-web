import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { createLocalizedMetadata } from "@/i18n/metadata";
import { LearnerPronunciation } from "@/features/learning/learner/pronunciation/LearnerPronunciation";
export const generateMetadata = createLocalizedMetadata("learnerVoice.title");
export default async function Page({ params }: { params: Promise<{ locale: Locale; attemptId: string }> }) {
  const values = await params;
  setRequestLocale(values.locale);
  return <LearnerPronunciation key={values.attemptId} attemptId={values.attemptId} />;
}
