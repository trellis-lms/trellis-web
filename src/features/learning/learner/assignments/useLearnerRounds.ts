"use client";
import { useOptionalAssessmentRuntime } from "@/features/learning/shared/assessment/AssessmentRuntimeContext";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { byDue, learnerResults, learnerRounds } from "@/entities/learning/assessment/learnerRounds.selectors";
import { learnerVideoRounds } from "@/entities/instructor/videoLessons/videoLessons.selectors";

/**
 * The signed-in student's rounds, video lessons and hand-ins, read from the same store the teacher
 * writes to. In the real-backend mode no sample store is mounted and `available` is false.
 */
export function useLearnerRounds() {
  const runtime = useOptionalAssessmentRuntime(),
    preview = useOptionalInstructorPreview();
  const deliveries = runtime?.deliveries ?? [];
  const now = preview?.classNow ?? "";
  const videos = preview ? learnerVideoRounds(preview.model, preview.learnerIdentity.id, now) : [];
  return {
    available: Boolean(runtime && preview),
    rounds: [...learnerRounds(deliveries, now), ...videos].sort(byDue),
    results: learnerResults(deliveries),
  };
}
