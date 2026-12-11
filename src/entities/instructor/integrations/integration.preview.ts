import {
  INTEGRATION_ACTIONS as A,
  IMPORT_SAMPLES,
  APPROVED_TOOLS,
  INTEGRATION_ERRORS as E,
} from "./integration.constants";
import {
  INSTRUCTOR_CAPABILITIES as C,
  INSTRUCTOR_ERRORS,
  INSTRUCTOR_OUTCOMES,
  INSTRUCTOR_NOW,
} from "../model/instructor.constants";
import { instructorCan, instructorCanReadCourse } from "../model/instructor.preview";
import { validateQuestionPayload } from "../questions/questionAuthoring.validation";
import { withActivity } from "../learners/learnerManagement.preview";
import type { InstructorModel, InstructorActor, InstructorResult } from "../model/instructor.types";
import type { IntegrationCommand } from "./integration.types";
export function applyIntegrationCommand(
  model: InstructorModel,
  command: IntegrationCommand,
  actor: InstructorActor,
): InstructorResult {
  const course = model.courses.find(
    (item) => item.course.slug === command.courseSlug && instructorCanReadCourse(actor.persona, item),
  );
  if (!course) return { ok: false, error: INSTRUCTOR_ERRORS.NOT_FOUND };
  const required = command.kind === A.IMPORT ? C.QUESTION_WRITE : C.CONTENT_WRITE;
  if (
    !instructorCan(actor.persona, required) ||
    (command.kind === A.IMPORT && !instructorCan(actor.persona, C.ANSWER_READ))
  )
    return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
  if (!course.versioning.draft) return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
  if (course.revision !== command.expectedRevision) return { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
  if (!command.confirmed || !command.reason.trim()) return { ok: false, error: INSTRUCTOR_ERRORS.REQUIRED };
  const key = `${command.courseSlug}:${command.sample}`;
  const sample = model.questionBank
    .filter(
      (item) =>
        item.courseSlug === course.course.slug &&
        item.revisions.some((revision) => validateQuestionPayload(revision.payload) === null),
    )
    .slice(0, 2);
  const tool = APPROVED_TOOLS.find((item) => item.id === command.toolId && item.scope === course.scope);
  if (command.kind === A.IMPORT && (command.sample !== IMPORT_SAMPLES.VALID || !sample.length))
    return { ok: false, error: E.IMPORT };
  if (command.kind === A.TOOL && (!tool || !course.lessons.some((item) => item.id === command.lessonId)))
    return { ok: false, error: E.TOOL };
  if (actor.outcome !== INSTRUCTOR_OUTCOMES.SUCCESS)
    return {
      ok: false,
      error:
        actor.outcome === INSTRUCTOR_OUTCOMES.CONFLICT
          ? INSTRUCTOR_ERRORS.CONFLICT
          : INSTRUCTOR_ERRORS.FAILURE,
    };
  if (command.kind === A.IMPORT && model.importedPackages.includes(key)) return { ok: true, model };
  let next = model;
  if (command.kind === A.IMPORT) {
    const imported = sample.map((question, index) => {
      const revision = question.revisions.find((item) => validateQuestionPayload(item.payload) === null);
      if (!revision) return question;
      const id = `import-${model.activitySequence}-${index}`;
      return {
        id,
        courseSlug: course.course.slug,
        revision: 1,
        creationKey: key,
        revisions: [
          {
            ...structuredClone(revision),
            id: `${id}:r1`,
            number: 1,
            sealed: false,
            at: INSTRUCTOR_NOW,
            author: "Noor Ali",
            summary: "Imported from the approved mapping sample",
          },
        ],
      };
    });
    next = {
      ...model,
      questionBank: [...model.questionBank, ...imported],
      importedPackages: [...model.importedPackages, key],
    };
  } else if (tool) {
    next = {
      ...model,
      toolLinks: [
        ...model.toolLinks.filter(
          (item) =>
            !(
              item.courseSlug === course.course.slug &&
              item.lessonId === command.lessonId &&
              item.draftId === course.versioning.draft?.id
            ),
        ),
        {
          courseSlug: course.course.slug,
          lessonId: command.lessonId,
          draftId: course.versioning.draft.id,
          toolId: tool.id,
        },
      ],
      courses: model.courses.map((item) =>
        item !== course ? item : { ...item, revision: item.revision + 1 },
      ),
    };
  }
  return {
    ok: true,
    model: withActivity(next, {
      action: command.kind === A.IMPORT ? "questionsImported" : "courseChanged",
      courseSlug: course.course.slug,
      actor: "Noor Ali",
      target: command.kind === A.IMPORT ? course.course.title : (tool?.name ?? course.course.title),
      reason: command.reason.trim(),
      outcome: "success",
    }),
  };
}
