"use client";

import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { viewerTimeZone } from "@/shared/lib/viewerTimeZone";

/** The signed-in learner's slice of the preview store, or null while the mock store is not there. */
export function useReviewLearner() {
  const preview = useOptionalInstructorPreview();
  if (!preview) return null;
  return {
    preview,
    store: preview.model,
    learnerId: preview.learnerIdentity.id,
    now: preview.classNow,
    zone: viewerTimeZone(),
  };
}

export type ReviewLearner = NonNullable<ReturnType<typeof useReviewLearner>>;
