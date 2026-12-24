"use client";

import { mistakeNotebook } from "@/entities/learning/mistakes/mistakes.selectors";
import { learnerMemberId } from "@/entities/learning/preview/learnerPreview.constants";
import { useOptionalAssessmentRuntime } from "@/features/learning/shared/assessment/AssessmentRuntimeContext";
import { useReviewLearner } from "../review/shared/useReviewLearner";

/** The signed-in student's notebook, read from the store their papers, videos and sets write to; null without one. */
export function useMistakes() {
  const learner = useReviewLearner(),
    runtime = useOptionalAssessmentRuntime();
  if (!learner || !runtime) return null;
  return {
    preview: learner.preview,
    now: learner.now,
    notebook: mistakeNotebook(learner.store, learnerMemberId(learner.learnerId), runtime.deliveries),
  };
}
