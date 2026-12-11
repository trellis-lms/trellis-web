import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { createLocalizedMetadata } from "@/i18n/metadata";
import { LearnerPrivacyDetail } from "@/features/learning/learner/privacy/LearnerPrivacyDetail";
export const generateMetadata = createLocalizedMetadata("learnerPrivacy.requests.title");
export default async function Page({ params }: { params: Promise<{ locale: Locale; requestId: string }> }) {
  const values = await params;
  setRequestLocale(values.locale);
  return <LearnerPrivacyDetail requestId={values.requestId} />;
}
