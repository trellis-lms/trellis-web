import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { releasedExamResult } from "@/entities/learning/review/review.examTerms";
import type { ReviewSource } from "@/entities/learning/review/review.types";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { lessonHref } from "./lessonHref";

export const SOURCE_LINK_KINDS = { VIDEO: "video", EXAM: "exam" } as const;

/** Where one of a card's sources can be revisited: a moment of a video, or the result page of an exam. */
export type SourceLink =
  | { kind: typeof SOURCE_LINK_KINDS.VIDEO; href: string }
  | { kind: typeof SOURCE_LINK_KINDS.EXAM; title: string; href: string | null };

export function sourceLinkOf(
  model: InstructorModel,
  learnerId: string,
  source: ReviewSource | undefined,
): SourceLink | null {
  if (!source) return null;
  const video = lessonHref(model, learnerId, source);
  if (video) return { kind: SOURCE_LINK_KINDS.VIDEO, href: video };
  if (!source.assessmentId) return null;
  const title = model.standaloneAssessments
    .find((exam) => exam.id === source.assessmentId)
    ?.revisions.at(-1)?.title;
  if (title === undefined) return null;
  const result = releasedExamResult(model, learnerId, source.assessmentId);
  return {
    kind: SOURCE_LINK_KINDS.EXAM,
    title,
    href: result ? LEARNING_ROUTES.result(result.attemptId) : null,
  };
}
