import { validAuthoringDocument } from "../courses/authoringDocument.preview";
import { richTextPlain, richAssetIds } from "@/ui/editor/richText.document";
import { VERSION_ERRORS } from "../courses/courseVersion.constants";
import { LESSON_KINDS } from "@/entities/learning/learning.constants";
import {
  INSTRUCTOR_COURSE_IDS,
  INSTRUCTOR_CAPABILITIES,
  INSTRUCTOR_ERRORS,
  INSTRUCTOR_MAX_LESSON_MINUTES,
  INSTRUCTOR_MIN_LESSON_MINUTES,
  INSTRUCTOR_NOW,
  INSTRUCTOR_OUTCOMES,
  INSTRUCTOR_PERSONAS,
  INSTRUCTOR_SCOPES,
} from "./instructor.constants";
import type {
  InstructorActor,
  InstructorCapability,
  InstructorCourse,
  InstructorModel,
  InstructorPersona,
  InstructorResult,
  SaveInstructorLesson,
} from "./instructor.types";

export function instructorCan(persona: InstructorPersona, capability: InstructorCapability): boolean {
  switch (persona) {
    case INSTRUCTOR_PERSONAS.PERSONAL:
      return [
        INSTRUCTOR_CAPABILITIES.DOCUMENT_READ,
        INSTRUCTOR_CAPABILITIES.DOCUMENT_WRITE,
        INSTRUCTOR_CAPABILITIES.LEARNER_READ,
        INSTRUCTOR_CAPABILITIES.LEARNER_MANAGE,
        INSTRUCTOR_CAPABILITIES.ACTIVITY_READ,
        INSTRUCTOR_CAPABILITIES.SUBMISSION_READ,
        INSTRUCTOR_CAPABILITIES.GRADE_WRITE,
        INSTRUCTOR_CAPABILITIES.GRADING_KEY_READ,
        INSTRUCTOR_CAPABILITIES.GROUP_READ,
        INSTRUCTOR_CAPABILITIES.COURSE_ASSIGN,
        INSTRUCTOR_CAPABILITIES.COURSE_READ,
        INSTRUCTOR_CAPABILITIES.CONTENT_WRITE,
        INSTRUCTOR_CAPABILITIES.QUESTION_READ,
        INSTRUCTOR_CAPABILITIES.QUESTION_WRITE,
        INSTRUCTOR_CAPABILITIES.ANSWER_READ,
        INSTRUCTOR_CAPABILITIES.ASSESSMENT_WRITE,
      ].some((value) => value === capability);
    case INSTRUCTOR_PERSONAS.INSTRUCTOR:
    case INSTRUCTOR_PERSONAS.UNRELATED:
      return (
        capability === INSTRUCTOR_CAPABILITIES.DOCUMENT_READ ||
        capability === INSTRUCTOR_CAPABILITIES.DOCUMENT_WRITE ||
        capability === INSTRUCTOR_CAPABILITIES.LEARNER_READ ||
        capability === INSTRUCTOR_CAPABILITIES.LEARNER_MANAGE ||
        capability === INSTRUCTOR_CAPABILITIES.ACTIVITY_READ ||
        capability === INSTRUCTOR_CAPABILITIES.SUBMISSION_READ ||
        capability === INSTRUCTOR_CAPABILITIES.GRADE_WRITE ||
        capability === INSTRUCTOR_CAPABILITIES.GRADING_KEY_READ ||
        capability === INSTRUCTOR_CAPABILITIES.GROUP_READ ||
        capability === INSTRUCTOR_CAPABILITIES.COURSE_ASSIGN ||
        capability === INSTRUCTOR_CAPABILITIES.COURSE_READ ||
        capability === INSTRUCTOR_CAPABILITIES.CONTENT_WRITE ||
        capability === INSTRUCTOR_CAPABILITIES.QUESTION_READ ||
        capability === INSTRUCTOR_CAPABILITIES.QUESTION_WRITE ||
        capability === INSTRUCTOR_CAPABILITIES.ANSWER_READ ||
        (persona === INSTRUCTOR_PERSONAS.INSTRUCTOR &&
          capability === INSTRUCTOR_CAPABILITIES.ASSESSMENT_WRITE) ||
        (persona === INSTRUCTOR_PERSONAS.INSTRUCTOR && capability === INSTRUCTOR_CAPABILITIES.COURSE_PUBLISH)
      );
    case INSTRUCTOR_PERSONAS.REVIEWER:
      return (
        capability === INSTRUCTOR_CAPABILITIES.COURSE_READ ||
        capability === INSTRUCTOR_CAPABILITIES.DOCUMENT_READ ||
        capability === INSTRUCTOR_CAPABILITIES.DOCUMENT_REVIEW
      );
    case INSTRUCTOR_PERSONAS.READER:
      return (
        capability === INSTRUCTOR_CAPABILITIES.DOCUMENT_READ ||
        capability === INSTRUCTOR_CAPABILITIES.LEARNER_READ ||
        capability === INSTRUCTOR_CAPABILITIES.ACTIVITY_READ ||
        capability === INSTRUCTOR_CAPABILITIES.COURSE_READ ||
        capability === INSTRUCTOR_CAPABILITIES.SUBMISSION_READ ||
        capability === INSTRUCTOR_CAPABILITIES.QUESTION_READ ||
        capability === INSTRUCTOR_CAPABILITIES.GROUP_READ
      );
    case INSTRUCTOR_PERSONAS.GRADER:
      return (
        capability === INSTRUCTOR_CAPABILITIES.COURSE_READ ||
        capability === INSTRUCTOR_CAPABILITIES.SUBMISSION_READ ||
        capability === INSTRUCTOR_CAPABILITIES.GRADE_WRITE ||
        capability === INSTRUCTOR_CAPABILITIES.GRADING_KEY_READ
      );
    case INSTRUCTOR_PERSONAS.ASSISTANT:
      return (
        capability === INSTRUCTOR_CAPABILITIES.COURSE_READ ||
        capability === INSTRUCTOR_CAPABILITIES.SUBMISSION_READ
      );
    case INSTRUCTOR_PERSONAS.NONE:
    default:
      return false;
  }
}
export function instructorCanReadCourse(persona: InstructorPersona, record: InstructorCourse): boolean {
  return (
    instructorCan(persona, INSTRUCTOR_CAPABILITIES.COURSE_READ) &&
    (persona === INSTRUCTOR_PERSONAS.PERSONAL
      ? record.scope === INSTRUCTOR_SCOPES.PERSONAL
      : persona === INSTRUCTOR_PERSONAS.UNRELATED
        ? record.scope === INSTRUCTOR_SCOPES.RESEARCH
        : record.scope === INSTRUCTOR_SCOPES.ACADEMY) &&
    (!(persona === INSTRUCTOR_PERSONAS.ASSISTANT || persona === INSTRUCTOR_PERSONAS.GRADER) ||
      record.course.slug === INSTRUCTOR_COURSE_IDS.CHINESE)
  );
}
export function saveInstructorLesson(
  model: InstructorModel,
  command: SaveInstructorLesson,
  actor: InstructorActor,
): InstructorResult {
  const record = model.courses.find(
    (item) => item.course.slug === command.courseSlug && instructorCanReadCourse(actor.persona, item),
  );
  if (!record || !record.lessons.some((item) => item.id === command.lesson.id)) {
    return { ok: false, error: INSTRUCTOR_ERRORS.NOT_FOUND };
  }
  if (!instructorCan(actor.persona, INSTRUCTOR_CAPABILITIES.CONTENT_WRITE)) {
    return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
  }
  if (!record.versioning.draft || record.versioning.draft.id !== command.draftId) {
    return { ok: false, error: VERSION_ERRORS.LOCKED };
  }
  if (record.lessonRevisions[command.lesson.id] !== command.expectedRevision) {
    return { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
  }
  if (
    !command.lesson.title.trim() ||
    !command.lesson.description.trim() ||
    (command.lesson.descriptionDocument !== undefined &&
      (!validAuthoringDocument(command.lesson.descriptionDocument, command.courseSlug) ||
        !richTextPlain(command.lesson.descriptionDocument).trim() ||
        richAssetIds(command.lesson.descriptionDocument).some((id) =>
          model.revokedAuthoringAssets.includes(id),
        ))) ||
    !Object.values(LESSON_KINDS).includes(command.lesson.kind)
  ) {
    return { ok: false, error: INSTRUCTOR_ERRORS.REQUIRED };
  }
  const durationMinutes = Number(command.lesson.duration);
  if (
    !command.lesson.duration.trim() ||
    !Number.isInteger(durationMinutes) ||
    durationMinutes < INSTRUCTOR_MIN_LESSON_MINUTES ||
    durationMinutes > INSTRUCTOR_MAX_LESSON_MINUTES
  ) {
    return { ok: false, error: INSTRUCTOR_ERRORS.DURATION };
  }
  if (actor.outcome !== INSTRUCTOR_OUTCOMES.SUCCESS) {
    return {
      ok: false,
      error:
        actor.outcome === INSTRUCTOR_OUTCOMES.CONFLICT
          ? INSTRUCTOR_ERRORS.CONFLICT
          : INSTRUCTOR_ERRORS.FAILURE,
    };
  }
  const original = record.lessons.find((item) => item.id === command.lesson.id);
  if (!original) {
    return { ok: false, error: INSTRUCTOR_ERRORS.NOT_FOUND };
  }
  const lesson = {
    ...original,
    title: command.lesson.title.trim(),
    description: command.lesson.description.trim(),
    descriptionDocument: command.lesson.descriptionDocument
      ? structuredClone(command.lesson.descriptionDocument)
      : undefined,
    kind: command.lesson.kind,
    durationMinutes,
  };
  return {
    ok: true,
    model: {
      ...model,
      courses: model.courses.map((item) =>
        item !== record
          ? item
          : {
              ...item,
              revision: item.revision + 1,
              lessonRevisions: { ...item.lessonRevisions, [lesson.id]: command.expectedRevision + 1 },
              row: { ...item.row, updatedAt: INSTRUCTOR_NOW },
              lessons: item.lessons.map((current) => (current.id === lesson.id ? lesson : current)),
              course: {
                ...item.course,
                savedMinutesAgo: 0,
                openLesson: item.course.openLesson.id === lesson.id ? lesson : item.course.openLesson,
                modules: item.course.modules.map((module) => ({
                  ...module,
                  lessons: module.lessons.map((current) => (current.id === lesson.id ? lesson : current)),
                })),
              },
            },
      ),
    },
  };
}
