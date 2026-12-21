import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { ReviewSessionPage } from "@/features/learning/learner/review/session/ReviewSessionPage";

export const generateMetadata = createLocalizedMetadata("learnerReview.session.metaTitle");

export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  setRequestLocale((await params).locale);
  return <ReviewSessionPage />;
}
