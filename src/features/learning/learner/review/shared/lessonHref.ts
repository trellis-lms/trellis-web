import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { ReviewSource } from "@/entities/learning/review/review.types";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";

/** The video lesson a card's sentence came from, when one of the learner's classes was given it. */
export function lessonHref(model: InstructorModel, learnerId: string, source: ReviewSource | undefined) {
  const lessonId = source?.lessonId;
  if (!lessonId) return null;
  const assignment = model.videoAssignments.find(
    (item) =>
      item.lessonId === lessonId &&
      !item.cancelledAt &&
      model.teachingCohorts.some(
        (cohort) =>
          item.cohortIds.includes(cohort.id) && cohort.members.some((member) => member.id === learnerId),
      ),
  );
  return assignment ? LEARNING_ROUTES.videoAssignment(assignment.id, source.startSeconds) : null;
}
