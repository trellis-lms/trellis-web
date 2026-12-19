"use client";
import { useOptionalAssessmentRuntime } from "@/features/learning/shared/assessment/AssessmentRuntimeContext";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { learnerResults, learnerRounds } from "@/entities/learning/assessment/learnerRounds.selectors";

/**
 * The signed-in student's rounds and hand-ins, read from the same store the teacher writes to. In the
 * real-backend mode no sample store is mounted and `available` is false.
 */
export function useLearnerRounds() {
  const runtime = useOptionalAssessmentRuntime(),
    preview = useOptionalInstructorPreview();
  const deliveries = runtime?.deliveries ?? [];
  return {
    available: Boolean(runtime && preview),
    rounds: learnerRounds(deliveries, preview?.classNow ?? ""),
    results: learnerResults(deliveries),
  };
}
