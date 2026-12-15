import { OFFLINE_MAPPING as M } from "./assessmentSession.constants";
import {
  SESSION_OFFLINE_PACKAGES as P,
  SESSION_ACTIONS as A,
  SESSION_ERRORS as E,
  SESSION_STATES as S,
} from "./assessmentSession.constants";
import { GRADING_MANUAL_ASSESSMENT_ID } from "../grading/grading.constants";
import { INSTRUCTOR_COURSE_IDS, INSTRUCTOR_NOW } from "../model/instructor.constants";
import { audienceLearners } from "./assessmentSession.selectors";
import { sessionActivity } from "./sessionActivity.preview";
import type { AssessmentSession, SessionCommand } from "./assessmentSession.types";
import type {
  InstructorActor,
  InstructorModel,
  InstructorPersona,
  InstructorResult,
} from "../model/instructor.types";
export const OFFLINE_SAMPLE = {
  pageId: "offline-writing-page-1",
  learnerUserId: "1004",
  submissionId: "sub-2",
  versionId: `${INSTRUCTOR_COURSE_IDS.CHINESE}:v1`,
  assessmentId: GRADING_MANUAL_ASSESSMENT_ID,
  questionRevisionId: "rev-5",
} as const;
export function offlineMappingStatus(
  model: InstructorModel,
  session: AssessmentSession,
  persona: InstructorPersona,
  packageId: string,
  learnerId: string,
  pageId: string,
) {
  if (packageId === P.MISSING) return M.MISSING_PAGE;
  if (packageId === P.AMBIGUOUS) return M.AMBIGUOUS;
  if (packageId === P.LOW_CONFIDENCE) return M.LOW_CONFIDENCE;
  if (packageId !== P.COMPLETE) return M.UNSUPPORTED;
  if (session.receipts.some((r) => r.packageId === packageId)) return M.RECEIPT;
  if (pageId !== OFFLINE_SAMPLE.pageId) return M.MISSING_PAGE;
  if (
    session.versionId !== OFFLINE_SAMPLE.versionId ||
    session.assessmentId !== OFFLINE_SAMPLE.assessmentId ||
    session.courseSlug !== INSTRUCTOR_COURSE_IDS.CHINESE
  )
    return M.VERSION;
  const matches = audienceLearners(model, session, session.settings, persona).filter(
    (l) => l.id === learnerId && l.learnerUserId === OFFLINE_SAMPLE.learnerUserId,
  );
  if (!matches.length) return M.UNMATCHED;
  if (matches.length !== 1) return M.AMBIGUOUS;
  const learner = matches[0],
    participant = session.participants.find((p) => p.learnerId === learnerId);
  if (
    !participant ||
    participant.restricted ||
    participant.invalidated ||
    participant.started ||
    participant.attemptId
  )
    return M.DUPLICATE;
  const sub = model.gradingSubmissions.find(
    (s) =>
      s.id === OFFLINE_SAMPLE.submissionId &&
      s.learnerUserId === learner?.learnerUserId &&
      s.cohortId === learner.cohortId &&
      s.courseSlug === session.courseSlug &&
      s.courseVersionId === session.versionId &&
      s.assessmentId === session.assessmentId &&
      s.questionRevisionId === OFFLINE_SAMPLE.questionRevisionId,
  );
  if (!sub) return M.UNMATCHED;
  if (model.assessmentAttempts.some((a) => a.answers.some((answer) => answer.manualSubmissionId === sub.id)))
    return M.DUPLICATE;
  return M.READY;
}
export function applySessionOffline(
  model: InstructorModel,
  session: AssessmentSession,
  command: SessionCommand,
  actor: InstructorActor,
): InstructorResult {
  if (session.source.kind !== "course") return { ok: false, error: E.PACKAGE };
  if (command.kind !== A.OFFLINE) return { ok: false, error: E.PACKAGE };
  const receipt = session.receipts.find((r) => r.packageId === command.packageId);
  if (receipt)
    return receipt.learnerId === command.learnerId && command.pageId === OFFLINE_SAMPLE.pageId
      ? { ok: true, model }
      : { ok: false, error: E.PACKAGE };
  if (session.state !== S.OPEN && session.state !== S.CLOSED) return { ok: false, error: E.STATE };
  if (
    offlineMappingStatus(
      model,
      session,
      actor.persona,
      command.packageId,
      command.learnerId,
      command.pageId,
    ) !== M.READY
  )
    return { ok: false, error: E.PACKAGE };
  const learner = model.managedLearners.find((l) => l.id === command.learnerId),
    sub = model.gradingSubmissions.find((s) => s.id === OFFLINE_SAMPLE.submissionId);
  if (!learner || !sub) return { ok: false, error: E.PACKAGE };
  const id = `${session.id}:${command.packageId}:attempt`;
  const next = {
    ...model,
    assessmentAttempts: [
      ...model.assessmentAttempts,
      {
        id,
        courseSlug: session.source.courseSlug,
        versionId: session.source.versionId,
        assessmentId: session.assessmentId,
        learnerUserId: learner.learnerUserId,
        learnerName: learner.name,
        cohortId: learner.cohortId,
        submittedAt: sub.submittedAt,
        answers: [
          {
            revisionId: sub.questionRevisionId,
            selectedOptionIds: [],
            text: sub.response,
            points: null,
            manualSubmissionId: sub.id,
          },
        ],
      },
    ],
  };
  return sessionActivity(
    next,
    {
      ...session,
      participants: session.participants.map((p) =>
        p.learnerId === learner.id
          ? {
              ...p,
              started: true,
              attemptId: id,
              attemptIds: [...new Set([...(p.attemptIds ?? []), ...(p.attemptId ? [p.attemptId] : []), id])],
            }
          : p,
      ),
      receipts: [
        ...session.receipts,
        { packageId: command.packageId, attemptId: id, learnerId: learner.id, at: INSTRUCTOR_NOW },
      ],
    },
    command,
    actor,
  );
}
