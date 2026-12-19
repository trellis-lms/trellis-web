import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { createLocalizedMetadata } from "@/i18n/metadata";
import { LearnerSettings } from "@/features/learning/learner/personal/LearnerSettings";
export const generateMetadata = createLocalizedMetadata("learnerPrivacy.settingsTitle");
export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  setRequestLocale((await params).locale);
  return <LearnerSettings />;
}
