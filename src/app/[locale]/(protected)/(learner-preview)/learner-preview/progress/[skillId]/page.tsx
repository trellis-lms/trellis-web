import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { createLocalizedMetadata } from "@/i18n/metadata";
import { LearnerEvidence } from "@/features/learning/learner/progress/LearnerEvidence";
export const generateMetadata = createLocalizedMetadata("learnerJourney.evidence.title");
export default async function Page({ params }: { params: Promise<{ locale: Locale; skillId: string }> }) {
  const values = await params;
  setRequestLocale(values.locale);
  return <LearnerEvidence skillId={values.skillId} />;
}
