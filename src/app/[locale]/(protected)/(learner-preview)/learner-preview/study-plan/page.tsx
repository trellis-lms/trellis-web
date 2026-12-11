import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { createLocalizedMetadata } from "@/i18n/metadata";
import { LearnerStudyPlan } from "@/features/learning/learner/personal/LearnerStudyPlan";
export const generateMetadata = createLocalizedMetadata("learnerJourney.plan.title");
export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  setRequestLocale((await params).locale);
  return <LearnerStudyPlan />;
}
