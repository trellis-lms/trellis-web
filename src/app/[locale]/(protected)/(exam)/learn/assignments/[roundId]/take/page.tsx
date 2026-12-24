import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { AssignmentTakeSwitch } from "@/features/learning/learner/assignments/live/AssignmentSwitches";
import { ExamFrame } from "@/features/learning/shared/assessment/ExamFrame";
import { getLearningComponentMessages } from "@/features/learning/shared/LearningInternationalization";
import { ATTEMPT_PARAM } from "@/shared/constants/routes/learning.routes";

export const generateMetadata = createLocalizedMetadata("learnerRounds.exam.metaTitle");

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale; roundId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // The id carries colons, which arrive percent-encoded in the segment.
  const { locale, roundId } = await params;
  setRequestLocale(locale);
  const attemptId = (await searchParams)[ATTEMPT_PARAM];
  // The frame sits in the page, not a layout: a layout's client code is counted for every
  // sibling route under (protected), which the learner pages do not need.
  return (
    <ExamFrame componentMessages={await getLearningComponentMessages()}>
      <AssignmentTakeSwitch
        roundId={decodeURIComponent(roundId)}
        attemptId={typeof attemptId === "string" ? attemptId : undefined}
      />
    </ExamFrame>
  );
}
