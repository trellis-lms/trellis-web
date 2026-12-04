import { canReadDocument, documentEligible, lessonWithdrawn } from "./material.selectors";
import {
  MATERIAL_ACTIONS as A,
  MATERIAL_STATES as S,
  MATERIAL_SCANS,
  MATERIAL_ERRORS as M,
} from "./material.constants";
import { MATERIAL_SAMPLES } from "./material.fixtures";
import { instructorCan, instructorCanReadCourse } from "../model/instructor.preview";
import {
  INSTRUCTOR_CAPABILITIES as C,
  INSTRUCTOR_ERRORS as E,
  INSTRUCTOR_OUTCOMES,
  INSTRUCTOR_NOW,
  INSTRUCTOR_PERSONAS,
} from "../model/instructor.constants";
import { withActivity } from "../learners/learnerManagement.preview";
import type { InstructorModel, InstructorActor, InstructorResult } from "../model/instructor.types";
import type { LearningDocument, MaterialCommand } from "./material.types";
export function applyMaterialCommand(
  model: InstructorModel,
  command: MaterialCommand,
  actor: InstructorActor,
): InstructorResult {
  const course = model.courses.find(
    (item) => item.course.slug === command.courseSlug && instructorCanReadCourse(actor.persona, item),
  );
  if (!course) return { ok: false, error: E.NOT_FOUND };
  const document = model.learningDocuments.find(
    (item) =>
      item.id === command.target &&
      item.courseSlug === command.courseSlug &&
      canReadDocument(model, actor.persona, item),
  );
  const review = command.kind === A.APPROVE || command.kind === A.REJECT;
  const capability = review
    ? C.DOCUMENT_REVIEW
    : command.kind === A.WITHDRAW
      ? C.COURSE_PUBLISH
      : C.DOCUMENT_WRITE;
  if (!instructorCan(actor.persona, capability)) return { ok: false, error: E.FORBIDDEN };
  if (!command.confirmed || !command.reason.trim()) return { ok: false, error: M.REQUIRED };
  if (command.kind === A.WITHDRAW) {
    const version = course.versioning.history.find((item) => item.id === command.versionId);
    if (!version || !version.content.lessons.some((item) => item.id === command.lessonId))
      return { ok: false, error: E.NOT_FOUND };
    if (course.revision !== command.expectedRevision) return { ok: false, error: E.CONFLICT };
    if (lessonWithdrawn(model, command.courseSlug, command.versionId, command.lessonId))
      return { ok: false, error: M.STATE };
  } else if (command.kind !== A.UPLOAD) {
    if (!document) return { ok: false, error: E.NOT_FOUND };
    if (document.revision !== command.expectedRevision) return { ok: false, error: E.CONFLICT };
    if (review && document.state !== S.PENDING) return { ok: false, error: M.STATE };
    if (
      command.kind === A.APPROVE &&
      (!documentEligible(document) || document.uploadedBy === "Document reviewer")
    )
      return { ok: false, error: M.ELIGIBILITY };
    if (command.kind === A.RESUBMIT && document.state !== S.REJECTED) return { ok: false, error: M.STATE };
    if (
      command.kind === A.ATTACH &&
      (!course.versioning.draft || document.state !== S.APPROVED || !documentEligible(document))
    )
      return { ok: false, error: M.ELIGIBILITY };
  }
  const sample = MATERIAL_SAMPLES.find((item) => item.id === command.sampleId);
  if (
    (command.kind === A.UPLOAD || command.kind === A.RESUBMIT) &&
    (!sample || !course.lessons.some((item) => item.id === command.lessonId))
  )
    return { ok: false, error: M.REQUIRED };
  if (actor.outcome !== INSTRUCTOR_OUTCOMES.SUCCESS)
    return { ok: false, error: actor.outcome === INSTRUCTOR_OUTCOMES.CONFLICT ? E.CONFLICT : E.FAILURE };
  const by = actor.persona === INSTRUCTOR_PERSONAS.REVIEWER ? "Document reviewer" : "Noor Ali";
  let next = model;
  if (command.kind === A.WITHDRAW) {
    next = {
      ...model,
      withdrawals: [
        ...model.withdrawals,
        {
          id: `withdrawal-${model.activitySequence}`,
          courseSlug: course.course.slug,
          versionId: command.versionId,
          lessonId: command.lessonId,
          at: INSTRUCTOR_NOW,
          actor: by,
          reason: command.reason.trim(),
        },
      ],
      courses: model.courses.map((item) =>
        item !== course ? item : { ...item, revision: item.revision + 1 },
      ),
    };
  } else if (command.kind === A.UPLOAD && sample) {
    const created: LearningDocument = {
      ...sample,
      id: `document-${model.activitySequence}`,
      courseSlug: course.course.slug,
      lessonId: command.lessonId,
      sourceId: `instructor-source-${model.activitySequence}`,
      version: 1,
      state: sample.scan === MATERIAL_SCANS.BLOCKED ? S.REJECTED : S.PENDING,
      revision: 1,
      uploadedBy: by,
      published: false,
      history: [{ actor: by, at: INSTRUCTOR_NOW, action: command.kind, reason: command.reason.trim() }],
    };
    next = { ...model, learningDocuments: [...model.learningDocuments, created] };
  } else if (document) {
    next = {
      ...model,
      learningDocuments: model.learningDocuments.map((item) =>
        item !== document
          ? item
          : {
              ...item,
              ...(command.kind === A.RESUBMIT && sample ? sample : {}),
              version: item.version + (command.kind === A.RESUBMIT ? 1 : 0),
              state:
                command.kind === A.APPROVE
                  ? S.APPROVED
                  : command.kind === A.REJECT
                    ? S.REJECTED
                    : command.kind === A.RESUBMIT
                      ? S.PENDING
                      : item.state,
              revision: item.revision + 1,
              history: [
                ...item.history,
                { actor: by, at: INSTRUCTOR_NOW, action: command.kind, reason: command.reason.trim() },
              ],
            },
      ),
    };
    if (command.kind === A.ATTACH)
      next = {
        ...next,
        courses: next.courses.map((item) =>
          item !== course
            ? item
            : {
                ...item,
                revision: item.revision + 1,
                sourceReference: { datasetId: document.sourceId, version: document.version },
              },
        ),
      };
  }
  return {
    ok: true,
    model: withActivity(next, {
      courseSlug: course.course.slug,
      action: command.kind === A.WITHDRAW ? "accessChanged" : "resourceChanged",
      actor: by,
      target: document?.fileName ?? course.course.title,
      reason: command.reason.trim(),
      outcome: "success",
    }),
  };
}
