import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { ReviewSessionPage } from "@/features/learning/learner/review/session/ReviewSessionPage";
import { ExamFrame } from "@/features/learning/shared/assessment/ExamFrame";
import { getLearningComponentMessages } from "@/features/learning/shared/LearningInternationalization";

export const generateMetadata = createLocalizedMetadata("learnerReview.session.metaTitle");

export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  setRequestLocale((await params).locale);
  // The frame sits in the page, not a layout: a layout's client code is counted for every
  // sibling route under (protected), which the learner pages do not need.
  return (
    <ExamFrame componentMessages={await getLearningComponentMessages()}>
      <ReviewSessionPage />
    </ExamFrame>
  );
}
