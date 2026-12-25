"use client";
import { useMe } from "@/entities/auth/auth.queries";
import { isStartGuideHidden, START_GUIDE_ROLES } from "@/entities/instructor/model/startGuide.preview";
import type { LearnerHome } from "@/entities/learning/home/home.types";
import { learnerMemberId } from "@/entities/learning/preview/learnerPreview.constants";
import { useReviewTotals } from "@/entities/learning/review/review.queries";
import { usePracticeSummary } from "@/entities/learning/selfStudy/selfStudy.queries";
import { useGuideHidden } from "@/features/learning/shared/onboarding/useGuideHidden";
import {
  useOptionalInstructorPreview,
  type InstructorContextValue,
} from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { studentSteps, type StudentProgress, type StudentStep } from "./studentStartGuide.steps";

export type StudentGuide = { steps: StudentStep[]; onHide: () => void };

function sampleProgress(preview: InstructorContextValue, classCount: number): StudentProgress {
  const learnerId = learnerMemberId(preview.learnerIdentity.id);
  const mine = <T extends { learnerId: string }>(items: readonly T[]) =>
    items.some((item) => item.learnerId === learnerId);
  const { model } = preview;
  return {
    hasClass: classCount > 0,
    hasVideo: mine(model.exerciseAttempts) || mine(model.videoProgress),
    hasWords: mine(model.reviewCards),
    hasPracticeSet: mine(model.selfStudySets),
  };
}

/**
 * The getting-started card, or null once hidden or finished. Ticked off from the sample store where
 * one is mounted, else from the server; nothing shows until every step is known.
 */
export function useStudentStartGuide(home: LearnerHome): StudentGuide | null {
  const preview = useOptionalInstructorPreview();
  const { isHidden, hide } = useGuideHidden(START_GUIDE_ROLES.STUDENT, useMe().data?.id ?? "");
  const isAsked = !preview && !isHidden;
  const cards = useReviewTotals(isAsked);
  const practice = usePracticeSummary(isAsked);
  const classes = home.classes.data,
    videos = home.videos.data;

  let progress: StudentProgress;
  let onHide = hide;
  if (preview) {
    const learnerId = learnerMemberId(preview.learnerIdentity.id);
    if (isStartGuideHidden(preview.model, START_GUIDE_ROLES.STUDENT, learnerId)) return null;
    progress = sampleProgress(preview, classes?.total ?? 0);
    onHide = () => preview.hideStartGuide(START_GUIDE_ROLES.STUDENT);
  } else {
    if (isHidden || !classes || !videos || !cards.data || !practice.data) return null;
    progress = {
      hasClass: (classes.total ?? 0) > 0,
      hasVideo: Boolean(videos.continueWatching) || videos.recent.length > 0,
      hasWords: (cards.data.total ?? 0) > 0,
      hasPracticeSet: practice.data.sets > 0,
    };
  }
  const steps = studentSteps(progress);
  return steps.some((step) => !step.done) ? { steps, onHide } : null;
}
