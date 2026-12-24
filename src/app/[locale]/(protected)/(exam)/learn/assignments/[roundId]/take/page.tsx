import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { isRoundsMocked } from "@/mocks/domains";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { AssignmentTakePage } from "@/features/learning/learner/assignments/AssignmentTakePage";
import { ExamFrame } from "@/features/learning/shared/assessment/ExamFrame";
import { getLearningComponentMessages } from "@/features/learning/shared/LearningInternationalization";

export const generateMetadata = createLocalizedMetadata("learnerRounds.exam.metaTitle");

export default async function Page({ params }: { params: Promise<{ locale: Locale; roundId: string }> }) {
  // The id carries colons, which arrive percent-encoded in the segment.
  const { locale, roundId } = await params;
  setRequestLocale(locale);
  // Taking an exam is not on the server yet.
  if (!isRoundsMocked()) notFound();
  // The frame sits in the page, not a layout: a layout's client code is counted for every
  // sibling route under (protected), which the learner pages do not need.
  return (
    <ExamFrame componentMessages={await getLearningComponentMessages()}>
      <AssignmentTakePage roundId={decodeURIComponent(roundId)} />
    </ExamFrame>
  );
}
