import {
  LEARNER_IDENTITIES,
  LEARNER_ACCESS,
  LEARNER_PERSONAS,
  LEARNER_SOURCE_STATES,
} from "./learnerPreview.constants";
import type {
  LearnerPreviewModel,
  LearnerPersona,
  LearnerAccess,
  LearnerCourse,
  LearnerSource,
} from "./learnerPreview.types";
export function learnerOwnsCourse(persona: LearnerPersona, course: LearnerCourse): boolean {
  return persona !== LEARNER_PERSONAS.NONE && course.learnerId === LEARNER_IDENTITIES[persona].id;
}
export function learnerCanOpenCourse(
  persona: LearnerPersona,
  access: LearnerAccess,
  course: LearnerCourse,
): boolean {
  return (
    learnerOwnsCourse(persona, course) &&
    access === LEARNER_ACCESS.AVAILABLE &&
    course.active &&
    course.published
  );
}
export function learnerCanOpenLesson(
  persona: LearnerPersona,
  access: LearnerAccess,
  course: LearnerCourse,
  lessonId: string,
): boolean {
  const lesson = course.lessons.find((item) => item.id === lessonId);
  return Boolean(
    learnerCanOpenCourse(persona, access, course) &&
    lesson?.published &&
    (!lesson.prerequisiteId ||
      course.lessons.some((item) => item.id === lesson.prerequisiteId && item.completed)),
  );
}
export function learnerCanReadSource(
  model: LearnerPreviewModel,
  persona: LearnerPersona,
  access: LearnerAccess,
  source: LearnerSource,
): boolean {
  const course = model.courses.find(
    (item) => item.slug === source.courseSlug && learnerCanOpenCourse(persona, access, item),
  );
  return Boolean(
    course &&
    learnerCanOpenLesson(persona, access, course, source.lessonId) &&
    source.version === course.version &&
    source.state === LEARNER_SOURCE_STATES.AVAILABLE,
  );
}
