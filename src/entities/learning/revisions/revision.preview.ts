import { canGradeSubmission } from "@/entities/instructor/grading/grading.preview";
import { SESSION_MODES } from "@/entities/instructor/sessions/assessmentSession.constants";
import {
  REVISION_ACTIONS as A,
  REVISION_ERRORS as E,
  REVISION_LIMITS as L,
  REVISION_STATES as S,
  TASK_STATES as T,
} from "./revision.types";
import type { RevisionActor, RevisionCommand, RevisionResult } from "./revision.types";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { releasedGrade, revisionRoot } from "./revision.selectors";
export function applyRevision(
  model: InstructorModel,
  command: RevisionCommand,
  actor: RevisionActor,
): RevisionResult {
  const fail = (error: (typeof E)[keyof typeof E]): RevisionResult => ({
    model,
    outcome: { ok: false, error },
  });
  const submission = model.gradingSubmissions.find((s) => s.id === command.submissionId);
  if (!actor.available || !submission || !Number.isFinite(Date.parse(actor.now))) return fail(E.ACCESS);
  const instructor = canGradeSubmission(model, actor.instructor.persona, submission, actor.userId);
  const learner =
    (submission.learnerUserId === actor.userId ||
      submission.learnerUserId === actor.institutionalLearnerId) &&
    submission.actorId === actor.userId;
  if (!instructor && !learner) return fail(E.ACCESS);
  if (submission.revision !== command.expectedRevision) return fail(E.STALE);
  if (actor.instructor.outcome !== "success")
    return fail(actor.instructor.outcome === "conflict" ? E.STALE : E.STATE);
  const root = revisionRoot(model, submission);
  if (!root) return fail(E.ACCESS);
  if (command.kind === A.TEMPLATE) {
    if (
      !instructor ||
      !command.title.trim() ||
      command.title.length > L.TITLE ||
      command.feedback.length > L.NOTE ||
      command.tasks.length > L.TASKS ||
      command.tasks.some((t) => !t.text.trim() || t.text.length > L.NOTE)
    )
      return fail(E.REQUIRED);
    const template = {
      id: `feedback-template:${model.contentNamespace}:${model.feedbackTemplates.length + 1}`,
      ownerId: actor.userId,
      title: command.title.trim(),
      feedback: command.feedback,
      tasks: structuredClone(command.tasks),
    };
    return {
      model: { ...model, feedbackTemplates: [...model.feedbackTemplates, template] },
      outcome: { ok: true },
    };
  }
  if (command.kind === A.REQUEST) {
    const released = releasedGrade(model, submission.id);
    if (!instructor || !released || released.grade.id !== command.gradeId) return fail(E.RELEASE);
    if (
      released.session.settings.mode !== SESSION_MODES.HOMEWORK ||
      released.session.state === "archived" ||
      submission.revisionRequests?.length ||
      model.gradingSubmissions.some((s) => s.revisionInfo?.parentId === submission.id)
    )
      return fail(E.STATE);
    if (!command.reason.trim() || command.reason.length > L.NOTE) return fail(E.REQUIRED);
    if (
      !Number.isFinite(Date.parse(command.deadline)) ||
      Date.parse(command.deadline) <= Date.parse(actor.now)
    )
      return fail(E.DEADLINE);
    const request = {
      id: `${submission.id}:revision-request`,
      gradeId: command.gradeId,
      deadline: command.deadline,
      reason: command.reason.trim(),
      at: actor.now,
      tasks: structuredClone(released.grade.tasks ?? []),
    };
    return {
      model: {
        ...model,
        gradingSubmissions: model.gradingSubmissions.map((s) =>
          s === submission
            ? { ...s, revision: s.revision + 1, revisionRequests: [...(s.revisionRequests ?? []), request] }
            : s,
        ),
      },
      outcome: { ok: true },
    };
  }
  if (command.kind === A.START) {
    const request = submission.revisionRequests?.find((r) => r.id === command.requestId);
    if (!learner || !request || !releasedGrade(model, submission.id)) return fail(E.ACCESS);
    if (Date.parse(actor.now) >= Date.parse(request.deadline)) return fail(E.DEADLINE);
    if (request.childId) return { model, outcome: { ok: true, submissionId: request.childId } };
    if ((submission.revisionInfo?.number ?? 1) >= L.VERSIONS) return fail(E.STATE);
    const id = `${root.id}:revision-${(submission.revisionInfo?.number ?? 1) + 1}`;
    if (model.gradingSubmissions.some((s) => s.id === id)) return fail(E.STATE);
    const child = {
      ...submission,
      id,
      revision: 1,
      response: submission.response,
      grades: [],
      revisionRequests: [],
      taskEvents: [],
      submittedAt: "",
      revisionInfo: {
        rootId: root.id,
        parentId: submission.id,
        requestId: request.id,
        number: (submission.revisionInfo?.number ?? 1) + 1,
        authorId: actor.userId,
        createdAt: actor.now,
        state: S.DRAFT,
        addressedTaskIds: [],
        changeNote: "",
      },
    };
    return {
      model: {
        ...model,
        gradingSubmissions: [
          ...model.gradingSubmissions.map((s) =>
            s === submission
              ? {
                  ...s,
                  revision: s.revision + 1,
                  revisionRequests: s.revisionRequests?.map((r) =>
                    r === request ? { ...r, childId: id } : r,
                  ),
                }
              : s,
          ),
          child,
        ],
      },
      outcome: { ok: true, submissionId: id },
    };
  }
  if (command.kind === A.TASK) {
    if (!instructor || !command.note.trim() || command.note.length > L.NOTE) return fail(E.REQUIRED);
    const addressed = root.taskEvents?.findLast(
      (e) => e.taskId === command.taskId && e.submissionId === submission.id,
    );
    if (!addressed) return fail(E.STATE);
    const event = {
      taskId: command.taskId,
      submissionId: submission.id,
      state: command.state,
      note: command.note.trim(),
      actorId: actor.userId,
      at: actor.now,
    };
    return {
      model: {
        ...model,
        gradingSubmissions: model.gradingSubmissions.map((s) =>
          s === root
            ? { ...s, revision: s.revision + 1, taskEvents: [...(s.taskEvents ?? []), event] }
            : s === submission
              ? { ...s, revision: s.revision + 1 }
              : s,
        ),
      },
      outcome: { ok: true },
    };
  }
  const info = submission.revisionInfo,
    parent = model.gradingSubmissions.find((s) => s.id === info?.parentId),
    request = parent?.revisionRequests?.find((r) => r.id === info?.requestId);
  if (!learner || !info || info.state !== S.DRAFT || !request || !releasedGrade(model, parent?.id ?? ""))
    return fail(E.ACCESS);
  if (Date.parse(actor.now) >= Date.parse(request.deadline)) return fail(E.DEADLINE);
  if (
    command.response.length > L.TEXT ||
    command.changeNote.length > L.NOTE ||
    new Set(command.addressedTaskIds).size !== command.addressedTaskIds.length ||
    command.addressedTaskIds.some((id) => !request.tasks.some((t) => t.id === id))
  )
    return fail(E.REQUIRED);
  if (command.kind === A.SUBMIT && (!command.response.trim() || !command.changeNote.trim()))
    return fail(E.REQUIRED);
  const submitted = command.kind === A.SUBMIT;
  return {
    model: {
      ...model,
      gradingSubmissions: model.gradingSubmissions.map((s) =>
        s === submission
          ? {
              ...s,
              revision: s.revision + 1,
              response: command.response,
              submittedAt: submitted ? actor.now : "",
              revisionInfo: {
                ...info,
                state: submitted ? S.SUBMITTED : S.DRAFT,
                changeNote: command.changeNote,
                addressedTaskIds: [...command.addressedTaskIds],
              },
            }
          : s === root && submitted
            ? {
                ...s,
                revision: s.revision + 1,
                taskEvents: [
                  ...(s.taskEvents ?? []),
                  ...command.addressedTaskIds.map((taskId) => ({
                    taskId,
                    submissionId: submission.id,
                    state: T.ADDRESSED,
                    actorId: actor.userId,
                    at: actor.now,
                    note: command.changeNote,
                  })),
                ],
              }
            : s,
      ),
    },
    outcome: { ok: true, submissionId: submission.id },
  };
}
