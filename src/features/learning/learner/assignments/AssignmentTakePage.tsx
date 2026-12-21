"use client";
import { ExamTakingPage } from "@/features/learning/shared/assessment/ExamTakingPage";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";

/** The exam page of a class round; handing in returns to the round's own page. */
export function AssignmentTakePage({ roundId }: { roundId: string }) {
  return <ExamTakingPage roundId={roundId} backHref={LEARNING_ROUTES.assignment(roundId)} />;
}
