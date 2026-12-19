import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { createLocalizedMetadata } from "@/i18n/metadata";
import { LearnerPrivacy } from "@/features/learning/learner/privacy/LearnerPrivacy";
export const generateMetadata = createLocalizedMetadata("learnerPrivacy.requests.title");
export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  setRequestLocale((await params).locale);
  return <LearnerPrivacy />;
}
