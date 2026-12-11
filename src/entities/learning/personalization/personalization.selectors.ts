import { learnerCanOpenLesson, learnerCanReadSource } from "../preview/learnerPreview.selectors";
import { LEARNER_IDENTITIES } from "../preview/learnerPreview.constants";
import type {
  LearnerAccess,
  LearnerCourse,
  LearnerPersona,
  LearnerPreviewModel,
} from "../preview/learnerPreview.types";
import {
  PERSONALIZATION_MODES as M,
  RECOMMENDATION_REASONS as R,
  RECOMMENDATION_CONSENT_OFF,
  LEARNING_GOALS,
} from "./personalization.constants";
import { GOAL_LESSON_ORDER } from "./personalization.fixtures";
import type { LessonRecommendation, PersonalizationMode } from "./personalization.types";
export function practiceLessonAvailable(
  model: LearnerPreviewModel,
  persona: LearnerPersona,
  access: LearnerAccess,
  course: LearnerCourse,
  lessonId: string,
): boolean {
  const lesson = course.lessons.find((item) => item.id === lessonId);
  return Boolean(
    lesson &&
    learnerCanOpenLesson(persona, access, course, lessonId) &&
    lesson.sourceIds.length &&
    lesson.sourceIds.every((id) => {
      const source = model.sources.find(
        (item) => item.id === id && item.lessonId === lessonId && item.courseSlug === course.slug,
      );
      return source && learnerCanReadSource(model, persona, access, source);
    }),
  );
}
export function recommendLessons(
  model: LearnerPreviewModel,
  persona: LearnerPersona,
  access: LearnerAccess,
  mode: PersonalizationMode,
): LessonRecommendation[] {
  const preferences = model.preferences[LEARNER_IDENTITIES[persona].id];
  const fallback: LessonRecommendation["fallback"] = !preferences?.personalization
    ? RECOMMENDATION_CONSENT_OFF
    : mode === M.AVAILABLE
      ? null
      : mode;
  const lessons = model.courses.flatMap((course) =>
    course.lessons
      .filter((lesson) => practiceLessonAvailable(model, persona, access, course, lesson.id))
      .map((lesson) => ({
        courseSlug: course.slug,
        lessonId: lesson.id,
        title: lesson.title,
        minutes: lesson.minutes,
        reason: lesson.completed ? R.REVIEW : lesson.id === course.currentLessonId ? R.RESUME : R.NEXT,
        fallback,
      })),
  );
  // Stable course/lesson order is the baseline when personalization is unavailable or declined.
  if (fallback) return lessons.sort((a, b) => Number(a.reason === R.REVIEW) - Number(b.reason === R.REVIEW));
  const preferredLessons = GOAL_LESSON_ORDER[preferences?.goal ?? LEARNING_GOALS.BALANCED];
  return lessons.sort(
    (a, b) =>
      Number(!preferredLessons.includes(a.lessonId)) - Number(!preferredLessons.includes(b.lessonId)) ||
      Number(a.minutes > (preferences?.dailyMinutes ?? 15)) -
        Number(b.minutes > (preferences?.dailyMinutes ?? 15)) ||
      Number(a.reason === R.REVIEW) - Number(b.reason === R.REVIEW),
  );
}
