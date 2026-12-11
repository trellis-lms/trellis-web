import { COURSE_ART, COURSE_LANGUAGES } from "@/entities/learning/learning.constants";
import { FRAMEWORK_LEVELS, STUDIO_COURSE } from "@/entities/learning/studio/studio.fixtures";
import { PUBLISH_STATES } from "@/entities/learning/studio/studio.constants";
import type { CourseDraftInput } from "@/entities/learning/studio/studio.types";
import type { RichDocument } from "@/ui/editor/richText.types";
import { isRichDocument } from "@/ui/editor/richText.document";
import {
  INSTRUCTOR_CAPABILITIES as C,
  INSTRUCTOR_ERRORS as E,
  INSTRUCTOR_OUTCOMES as O,
  INSTRUCTOR_PERSONAS as P,
  INSTRUCTOR_SCOPES,
  INSTRUCTOR_NOW,
} from "../model/instructor.constants";
import { instructorCan } from "../model/instructor.preview";
import type {
  InstructorActor,
  InstructorModel,
  InstructorResult,
  InstructorCourse,
} from "../model/instructor.types";
export type CreateInstructorCourse = CourseDraftInput & { document: RichDocument };
const COURSE_PREFIX = "authored-course-";
export function createInstructorCourse(
  model: InstructorModel,
  command: CreateInstructorCourse,
  actor: InstructorActor,
): InstructorResult {
  if (!instructorCan(actor.persona, C.CONTENT_WRITE)) return { ok: false, error: E.FORBIDDEN };
  if (
    !command.title.trim() ||
    (!command.subject?.trim() && !command.language) ||
    (command.language !== undefined &&
      (!Object.values(COURSE_LANGUAGES).includes(command.language) ||
        !command.framework ||
        !command.level ||
        !FRAMEWORK_LEVELS[command.framework]?.includes(command.level))) ||
    !isRichDocument(command.document, [])
  )
    return { ok: false, error: E.REQUIRED };
  if (actor.outcome !== O.SUCCESS)
    return { ok: false, error: actor.outcome === O.CONFLICT ? E.CONFLICT : E.FAILURE };
  const slug = `${COURSE_PREFIX}${model.courses.length + 1}`;
  const course: InstructorCourse = {
    scope:
      actor.persona === P.PERSONAL
        ? INSTRUCTOR_SCOPES.PERSONAL
        : actor.persona === P.UNRELATED
          ? INSTRUCTOR_SCOPES.RESEARCH
          : INSTRUCTOR_SCOPES.ACADEMY,
    sourceReference: null,
    revision: 1,
    lessonRevisions: {},
    lessons: [],
    row: {
      subject: command.subject?.trim(),
      slug,
      title: command.title.trim(),
      language: command.language,
      art: COURSE_ART.CAMPUS,
      publishState: PUBLISH_STATES.DRAFT,
      versionCount: 0,
      learnerCount: 0,
      updatedAt: INSTRUCTOR_NOW,
    },
    course: {
      subject: command.subject?.trim(),
      slug,
      title: command.title.trim(),
      language: command.language,
      framework: command.framework,
      level: command.level,
      art: COURSE_ART.CAMPUS,
      publishState: PUBLISH_STATES.DRAFT,
      savedMinutesAgo: 0,
      modules: [],
      openLesson: STUDIO_COURSE.openLesson,
      descriptionDocument: structuredClone(command.document),
    },
    versioning: {
      draft: { id: `${slug}:v1`, number: 1, baseVersionId: "", summary: command.summary },
      history: [],
      rules: {},
      assessments: [],
      references: [],
    },
  };
  return { ok: true, model: { ...model, courses: [...model.courses, course] } };
}
