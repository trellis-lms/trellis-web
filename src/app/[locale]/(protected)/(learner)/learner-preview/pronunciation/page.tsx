import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { createLocalizedMetadata } from "@/i18n/metadata";
import { LearnerPronunciation } from "@/features/learning/learner/pronunciation/LearnerPronunciation";
export const generateMetadata = createLocalizedMetadata("learnerVoice.title");
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<{ prompt?: string }>;
}) {
  setRequestLocale((await params).locale);
  const query = await searchParams;
  return <LearnerPronunciation requestedPrompt={query.prompt} />;
}
