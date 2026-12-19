import { classroomRoundAllowed } from "../classroom/classroom.access";
import type { WorkbookProgress } from "../workbooks/workbook.types";
import { workbookReadable, validWorkbookProgress } from "../workbooks/workbook.sources";
import { structuredAnswerCorrect, validStructuredResponse } from "./question.interactions";
import { PRACTICE_CONFIDENCE } from "../personalization/examPrep.constants";
import { personalPracticeAllowed } from "../personalization/examPrep.access";
import { expiredAttempt } from "./assessmentRuntime.lifecycle";
import { ASSESSMENT_SOURCE_KINDS as SOURCE } from "@/entities/learning/assessment/assessmentDefinition.constants";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { ReviewAttempt } from "@/entities/instructor/assessmentReview/assessmentReview.types";
import type { GradingSubmission } from "@/entities/instructor/grading/grading.types";
import type {
  AssessmentSession,
  SessionParticipant,
} from "@/entities/instructor/sessions/assessmentSession.types";
import { audienceLearners } from "@/entities/instructor/sessions/assessmentSession.selectors";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { INSTRUCTOR_PERSONAS } from "@/entities/instructor/model/instructor.constants";
import { SESSION_STATES } from "@/entities/instructor/sessions/assessmentSession.constants";
import { QUESTION_KINDS } from "../studio/studio.constants";
import { deliverySnapshot } from "./assessmentDelivery.selectors";
import { scorePoints } from "./scoring";
import {
  ATTEMPT_STATES as S,
  RUNTIME_ACTIONS as A,
  RUNTIME_ERRORS as E,
  RUNTIME_LIMITS as L,
  SESSION_LATE_POLICIES,
} from "./assessmentRuntime.constants";
import type { RuntimeActor, RuntimeCommand, RuntimeResponse, RuntimeResult } from "./assessmentRuntime.types";

export function runtimeParticipant(session: AssessmentSession, actor: RuntimeActor) {
  if (session.source.kind === SOURCE.COURSE) {
    const id = actor.institutionalLearnerId;
    return session.participants.find((p) => p.userId === id || (!p.userId && p.learnerId === id));
  }
  return session.participants.find(
    (p) => p.userId === actor.userId || (actor.memberId !== undefined && p.userId === actor.memberId),
  );
}
export function runtimeOwnsAttempt(attempt: ReviewAttempt, session: AssessmentSession, actor: RuntimeActor) {
  if (attempt.sessionId)
    return (
      attempt.sessionId === session.id &&
      (attempt.actorId === actor.userId ||
        (actor.memberId !== undefined && attempt.actorId === actor.memberId)) &&
      attempt.assessmentId === session.assessmentId &&
      JSON.stringify(attempt.source) === JSON.stringify(session.source)
    );
  const participant = runtimeParticipant(session, actor);
  return (
    session.source.kind === SOURCE.COURSE &&
    Boolean(
      participant && (participant.attemptId === attempt.id || participant.attemptIds?.includes(attempt.id)),
    ) &&
    attempt.learnerUserId === actor.institutionalLearnerId &&
    attempt.courseSlug === session.source.courseSlug &&
    attempt.versionId === session.source.versionId &&
    attempt.assessmentId === session.assessmentId
  );
}
export function canRuntimeParticipate(
  model: InstructorModel,
  session: AssessmentSession,
  p: SessionParticipant,
  actor: RuntimeActor,
) {
  if (session.source.kind === SOURCE.CLASSROOM)
    return Boolean(
      session.source.parentSessionId &&
      session.source.roundId &&
      !p.restricted &&
      !p.invalidated &&
      classroomRoundAllowed(model, session.source.parentSessionId, session.source.roundId, actor, session.id),
    );
  if (session.source.kind === SOURCE.WORKBOOK && session.source.practiceOwnerId)
    return (
      actor.available &&
      session.source.practiceOwnerId === actor.userId &&
      p.userId === actor.userId &&
      !p.restricted &&
      !p.invalidated &&
      workbookReadable(
        model,
        session.source.workbookId,
        session.source.revisionId,
        actor.userId,
        session.source.shareId,
      )
    );
  if (session.source.kind === SOURCE.PERSONAL)
    return (
      personalPracticeAllowed(model, session.source, actor) &&
      p.userId === actor.userId &&
      !p.restricted &&
      !p.invalidated
    );
  if (session.source.kind === SOURCE.PACK) {
    const source = session.source,
      pack = model.studyPacks.find((entry) => entry.id === source.packId && !entry.archived);
    return (
      actor.available &&
      p.userId === actor.userId &&
      !p.restricted &&
      !p.invalidated &&
      Boolean(
        pack &&
        (pack.ownerId === actor.userId ||
          model.packShares.some(
            (share) =>
              share.id === source.shareId &&
              share.packId === pack.id &&
              share.revisionId === source.revisionId &&
              !share.revoked,
          )),
      )
    );
  }
  return (
    actor.available &&
    !p.restricted &&
    !p.invalidated &&
    audienceLearners(
      model,
      session,
      session.settings,
      // Teaching is personal: course sessions are taught from the instructor's own classes too.
      INSTRUCTOR_PERSONAS.PERSONAL,
    ).some((l) => l.id === p.learnerId)
  );
}
function acceptsWork(session: AssessmentSession, now: number) {
  return (
    (session.state === SESSION_STATES.OPEN ||
      (session.state === SESSION_STATES.SCHEDULED && Boolean(session.settings.opensAt))) &&
    (!session.settings.opensAt || now >= Date.parse(session.settings.opensAt)) &&
    (!session.settings.closesAt || now < Date.parse(session.settings.closesAt))
  );
}
function deadline(session: AssessmentSession, started: number) {
  const limits = [
    session.settings.closesAt ? Date.parse(session.settings.closesAt) : Infinity,
    session.settings.durationMinutes === null
      ? Infinity
      : started + session.settings.durationMinutes * L.MINUTE_MS,
    session.settings.lateSubmission === SESSION_LATE_POLICIES.REJECT && session.settings.dueAt
      ? Date.parse(session.settings.dueAt)
      : Infinity,
  ];
  const at = Math.min(...limits);
  return Number.isFinite(at) ? new Date(at).toISOString() : null;
}
function replaceAttempt(model: InstructorModel, attempt: ReviewAttempt): InstructorModel {
  return {
    ...model,
    assessmentAttempts: model.assessmentAttempts.map((a) => (a.id === attempt.id ? attempt : a)),
  };
}
function expire(model: InstructorModel, attempt: ReviewAttempt): RuntimeResult {
  return {
    ok: true,
    attemptId: attempt.id,
    model: replaceAttempt(model, expiredAttempt(attempt)),
  };
}
function responseSignature(responses: RuntimeResponse[], workbook?: WorkbookProgress) {
  const answers = JSON.stringify(
    responses.map((r) => [
      r.revisionId,
      [...r.selectedOptionIds].sort(),
      r.text,
      ...(r.confidence ? [r.confidence] : []),
      ...(r.pairs ? [r.pairs] : []),
      ...(r.orderedIds ? [r.orderedIds] : []),
    ]),
  );
  return workbook ? JSON.stringify([answers, workbook]) : answers;
}
/** Objective evaluation uses stable option IDs and integer hundredths from the pinned delivery. */
function objectiveUnits(
  payload: NonNullable<ReturnType<typeof resolveQuestionRevision>>["revision"]["payload"],
  response: RuntimeResponse,
  maximum: number,
) {
  if (payload.kind === QUESTION_KINDS.MATCHING || payload.kind === QUESTION_KINDS.ORDERING)
    return structuredAnswerCorrect(payload, response) ? maximum : 0;
  if (payload.kind === QUESTION_KINDS.ESSAY) return null;
  if (payload.kind === QUESTION_KINDS.SHORT_ANSWER)
    return payload.acceptedAnswers.some(
      (answer) => answer.trim().normalize("NFC") === response.text.trim().normalize("NFC"),
    )
      ? maximum
      : 0;
  const expected =
    payload.kind === QUESTION_KINDS.MULTI_CHOICE
      ? (payload.correctOptionIds ?? [])
      : [payload.correctOptionId];
  return expected.length === response.selectedOptionIds.length &&
    expected.every((id) => response.selectedOptionIds.includes(id))
    ? maximum
    : 0;
}
export function applyAssessmentRuntime(
  model: InstructorModel,
  command: RuntimeCommand,
  actor: RuntimeActor,
): RuntimeResult {
  const now = Date.parse(actor.now);
  if (!actor.available || !actor.userId || !Number.isFinite(now)) return { ok: false, error: E.ACCESS };
  const session = model.assessmentSessions.find((s) => s.id === command.sessionId);
  const p = session && runtimeParticipant(session, actor);
  if (!session || !p) return { ok: false, error: E.ACCESS };
  const snapshot = deliverySnapshot(model, session);
  if (!snapshot) return { ok: false, error: E.ACCESS };
  const owned = model.assessmentAttempts.filter((a) => runtimeOwnsAttempt(a, session, actor));
  if (command.kind === A.START) {
    if (!canRuntimeParticipate(model, session, p, actor) || !acceptsWork(session, now))
      return { ok: false, error: E.ACCESS };
    const active = owned.find((a) => a.state === S.ACTIVE);
    if (active)
      return active.expiresAt && now >= Date.parse(active.expiresAt)
        ? expire(model, active)
        : { ok: true, model, attemptId: active.id };
    if (session.revision !== command.expectedSessionRevision) return { ok: false, error: E.CONFLICT };
    if (session.settings.maxAttempts !== null && owned.length >= session.settings.maxAttempts)
      return { ok: false, error: E.LIMIT };
    const expiresAt = deadline(session, now);
    if (expiresAt && now >= Date.parse(expiresAt)) return { ok: false, error: E.EXPIRED };
    const id = `${session.id}:${p.learnerId}:attempt-${owned.length + 1}`;
    const attempt: ReviewAttempt = {
      id,
      source: structuredClone(session.source),
      sessionId: session.id,
      // The seat's own id: a class round seats students by member id, a practice round by account id.
      actorId: p.userId ?? actor.userId,
      ...(session.source.kind === SOURCE.COURSE
        ? { courseSlug: session.source.courseSlug, versionId: session.source.versionId }
        : {}),
      assessmentId: session.assessmentId,
      cohortId: p.cohortId ?? model.managedLearners.find((l) => l.id === p.learnerId)?.cohortId ?? "",
      learnerUserId: p.userId ?? actor.institutionalLearnerId ?? actor.userId,
      learnerName: p.name ?? actor.name,
      startedAt: actor.now,
      expiresAt,
      submittedAt: null,
      revision: 1,
      state: S.ACTIVE,
      ...(session.source.kind === SOURCE.WORKBOOK ? { workbook: { checks: [], selfReviews: [] } } : {}),
      answers: snapshot.questionRevisionIds.map((revisionId) => ({
        revisionId,
        selectedOptionIds: [],
        text: "",
        points: null,
        manualSubmissionId: null,
      })),
    };
    return {
      ok: true,
      attemptId: id,
      model: {
        ...model,
        assessmentAttempts: [...model.assessmentAttempts, attempt],
        assessmentSessions: model.assessmentSessions.map((s) =>
          s === session
            ? {
                ...s,
                revision: s.revision + 1,
                participants: s.participants.map((row) =>
                  row === p
                    ? {
                        ...row,
                        started: true,
                        attemptId: id,
                        attemptIds: [
                          ...new Set([
                            ...(row.attemptIds ?? []),
                            ...(row.attemptId ? [row.attemptId] : []),
                            id,
                          ]),
                        ],
                      }
                    : row,
                ),
              }
            : s,
        ),
      },
    };
  }
  const attempt = owned.find((a) => a.id === command.attemptId);
  if (!attempt) return { ok: false, error: E.ACCESS };
  if (command.kind === A.SUBMIT && attempt.receipt) {
    const ordered = snapshot.questionRevisionIds.map((id) =>
      command.responses.find((r) => r.revisionId === id),
    );
    return ordered.every((r) => r !== undefined) &&
      command.responses.length === ordered.length &&
      responseSignature(
        ordered.filter((r) => r !== undefined),
        command.workbook,
      ) === attempt.receipt.signature
      ? { ok: true, model, attemptId: attempt.id, receipt: attempt.receipt.id }
      : { ok: false, error: E.CONFLICT };
  }
  if (attempt.revision !== command.expectedRevision) return { ok: false, error: E.CONFLICT };
  if (attempt.state !== S.ACTIVE)
    return command.kind === A.RESUME
      ? { ok: true, model, attemptId: attempt.id }
      : { ok: false, error: E.STATE };
  if ((attempt.expiresAt && now >= Date.parse(attempt.expiresAt)) || !acceptsWork(session, now))
    return expire(model, attempt);
  if (!canRuntimeParticipate(model, session, p, actor)) return { ok: false, error: E.ACCESS };
  if (command.kind === A.RESUME) return { ok: true, model, attemptId: attempt.id };
  if (command.kind === A.EXPIRE) return { ok: false, error: E.STATE };
  if (!("responses" in command)) return { ok: false, error: E.STATE };
  if (
    command.responses.length !== snapshot.questionRevisionIds.length ||
    new Set(command.responses.map((r) => r.revisionId)).size !== command.responses.length
  )
    return { ok: false, error: E.ANSWERS };
  const ordered = snapshot.questionRevisionIds.map((id) =>
    command.responses.find((r) => r.revisionId === id),
  );
  if (
    ordered.some((r) => {
      const payload = r && resolveQuestionRevision(model, r.revisionId)?.revision.payload;
      return (
        !r ||
        !payload ||
        !validStructuredResponse(payload, r) ||
        ((payload.kind === QUESTION_KINDS.MATCHING || payload.kind === QUESTION_KINDS.ORDERING) &&
          (r.selectedOptionIds.length > 0 || r.text.length > 0)) ||
        r.text.length > L.RESPONSE ||
        new Set(r.selectedOptionIds).size !== r.selectedOptionIds.length ||
        r.selectedOptionIds.some((id) => !payload.options.some((o) => o.id === id)) ||
        (payload.kind !== QUESTION_KINDS.MULTI_CHOICE && r.selectedOptionIds.length > 1) ||
        ((payload.kind === QUESTION_KINDS.ESSAY || payload.kind === QUESTION_KINDS.SHORT_ANSWER) &&
          r.selectedOptionIds.length > 0)
      );
    })
  )
    return { ok: false, error: E.ANSWERS };
  if (
    ordered.some(
      (r) =>
        r?.confidence &&
        (!Object.values(PRACTICE_CONFIDENCE).includes(r.confidence) ||
          !actor.personalization ||
          (session.source.kind !== SOURCE.PACK && session.source.kind !== SOURCE.PERSONAL)),
    )
  )
    return { ok: false, error: E.ANSWERS };
  if (session.source.kind === SOURCE.WORKBOOK) {
    if (!command.workbook || !validWorkbookProgress(model, session.source, command.workbook))
      return { ok: false, error: E.ANSWERS };
  } else if (command.workbook) return { ok: false, error: E.ANSWERS };
  const submissions: GradingSubmission[] = [];
  const answers = ordered.flatMap((response) => {
    if (!response) return [];
    const payload = resolveQuestionRevision(model, response.revisionId)?.revision.payload;
    if (!payload) return [];
    const submitting = command.kind === A.SUBMIT;
    const manualSubmissionId =
      submitting &&
      payload.kind === QUESTION_KINDS.ESSAY &&
      session.source.kind !== SOURCE.PACK &&
      session.source.kind !== SOURCE.PERSONAL &&
      !(session.source.kind === SOURCE.WORKBOOK && session.source.practiceOwnerId)
        ? `${attempt.id}:${response.revisionId}:submission`
        : null;
    if (manualSubmissionId)
      submissions.push({
        id: manualSubmissionId,
        revision: 1,
        source: structuredClone(session.source),
        sessionId: session.id,
        actorId: attempt.actorId ?? actor.userId,
        ...(session.source.kind === SOURCE.COURSE
          ? { courseSlug: session.source.courseSlug, courseVersionId: session.source.versionId }
          : {}),
        learnerUserId: attempt.learnerUserId,
        learnerName: attempt.learnerName,
        cohortId: attempt.cohortId,
        assessmentId: session.assessmentId,
        questionRevisionId: response.revisionId,
        rubricId: snapshot.rubricIds[response.revisionId] ?? "",
        submittedAt: actor.now,
        response: response.text,
        attachments: [],
        grades: [],
      });
    return [
      {
        ...response,
        selectedOptionIds: [...response.selectedOptionIds],
        points: submitting
          ? (() => {
              const units = objectiveUnits(payload, response, snapshot.pointUnits[response.revisionId] ?? 0);
              return units === null ? null : scorePoints(units);
            })()
          : null,
        manualSubmissionId,
      },
    ];
  });
  if (submissions.some((sub) => !sub.rubricId)) return { ok: false, error: E.ANSWERS };
  const receipt =
    command.kind === A.SUBMIT
      ? {
          id: `${attempt.id}:receipt`,
          signature: responseSignature(
            ordered.filter((r) => r !== undefined),
            command.workbook,
          ),
        }
      : undefined;
  const next = replaceAttempt(model, {
    ...attempt,
    revision: (attempt.revision ?? 0) + 1,
    answers,
    ...(command.workbook ? { workbook: structuredClone(command.workbook) } : {}),
    state: command.kind === A.SUBMIT ? S.SUBMITTED : S.ACTIVE,
    submittedAt: command.kind === A.SUBMIT ? actor.now : null,
    receipt,
  });
  return {
    ok: true,
    attemptId: attempt.id,
    ...(receipt ? { receipt: receipt.id } : {}),
    model: { ...next, gradingSubmissions: [...next.gradingSubmissions, ...submissions] },
  };
}
