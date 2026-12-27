"use client";

import { useLearnerHome } from "@/entities/learning/home/home.queries";
import type { LearnerHome } from "@/entities/learning/home/home.types";
import { learnerMemberId } from "@/entities/learning/preview/learnerPreview.constants";
import { useReviewTotals } from "@/entities/learning/review/review.queries";
import { usePracticeSummary } from "@/entities/learning/selfStudy/selfStudy.queries";
import { studentSteps, type StudentProgress } from "../learner/home/studentStartGuide.steps";
import {
  useOptionalInstructorPreview,
  type InstructorContextValue,
} from "../studio/shared/preview/InstructorPreviewContext";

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
 * How far a student is through the getting-started steps: from the sample store where one is mounted,
 * else from the server. Undefined until every step is known.
 */
export function useStudentStartProgress(
  home: LearnerHome | undefined,
  isAsked: boolean,
): StudentProgress | undefined {
  const preview = useOptionalInstructorPreview();
  const isLive = !preview && isAsked;
  const cards = useReviewTotals(isLive);
  const practice = usePracticeSummary(isLive);
  const classes = home?.classes.data,
    videos = home?.videos.data;
  if (!isAsked) return undefined;
  if (preview) return sampleProgress(preview, classes?.total ?? 0);
  if (!classes || !videos || !cards.data || !practice.data) return undefined;
  return {
    hasClass: (classes.total ?? 0) > 0,
    hasVideo: Boolean(videos.continueWatching) || videos.recent.length > 0,
    hasWords: (cards.data.total ?? 0) > 0,
    hasPracticeSet: practice.data.sets > 0,
  };
}

/** Whether every step is ticked, for where the card itself is not on screen. */
export function useIsStudentStartDone(isAsked: boolean): boolean | undefined {
  const home = useLearnerHome(isAsked);
  const progress = useStudentStartProgress(home.data, isAsked);
  // A home that cannot be read shows no card either way, so the switch stays as stored.
  if (home.isError) return false;
  return progress && studentSteps(progress).every((step) => step.done);
}
