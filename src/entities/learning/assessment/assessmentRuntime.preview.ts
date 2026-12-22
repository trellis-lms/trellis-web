import { structuredAnswerCorrect, validStructuredResponse } from "./question.interactions";
import { expiredAttempt } from "./assessmentRuntime.lifecycle";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { ReviewAttempt } from "@/entities/instructor/assessmentReview/assessmentReview.types";
import type { GradingSubmission } from "@/entities/instructor/grading/grading.types";
import type {
  AssessmentSession,
  SessionParticipant,
} from "@/entities/instructor/sessions/assessmentSession.types";
import { isLearnerSuspended } from "@/entities/instructor/learners/learnerManagement.selectors";
import { audienceLearners } from "@/entities/instructor/sessions/assessmentSession.selectors";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { INSTRUCTOR_PERSONAS } from "@/entities/instructor/model/instructor.constants";
import { SESSION_STATES } from "@/entities/instructor/sessions/assessmentSession.constants";
import { QUESTION_KINDS } from "../studio/studio.constants";
import { deliverySnapshot } from "./assessmentDelivery.selectors";
import { scorePoints } from "./scoring";
import { attemptOrderFor } from "./attemptOrder.preview";
import {
  ATTEMPT_STATES as S,
  RUNTIME_ACTIONS as A,
  RUNTIME_ERRORS as E,
  RUNTIME_LIMITS as L,
  MOCK_NETWORK,
  SESSION_LATE_POLICIES,
  SUBMIT_KINDS,
  TIME_UP_GRACE_MS,
} from "./assessmentRuntime.constants";
import type {
  NetworkRecord,
  RuntimeActor,
  RuntimeCommand,
  RuntimeResponse,
  RuntimeResult,
} from "./assessmentRuntime.types";

export function runtimeParticipant(session: AssessmentSession, actor: RuntimeActor) {
  return session.participants.find(
    (p) => p.userId === actor.userId || (actor.memberId !== undefined && p.userId === actor.memberId),
  );
}
export function runtimeOwnsAttempt(attempt: ReviewAttempt, session: AssessmentSession, actor: RuntimeActor) {
  return (
    attempt.sessionId === session.id &&
    (attempt.actorId === actor.userId ||
      (actor.memberId !== undefined && attempt.actorId === actor.memberId)) &&
    attempt.assessmentId === session.assessmentId &&
    JSON.stringify(attempt.source) === JSON.stringify(session.source)
  );
}
export function canRuntimeParticipate(
  model: InstructorModel,
  session: AssessmentSession,
  p: SessionParticipant,
  actor: RuntimeActor,
) {
  return (
    actor.available &&
    !p.restricted &&
    !p.invalidated &&
    // A link taker is not on the class roster: the link, not the audience, let them in.
    (p.via !== undefined ||
      audienceLearners(
        model,
        session,
        session.settings,
        // Teaching is personal: a round is taught from the instructor's own classes.
        INSTRUCTOR_PERSONAS.PERSONAL,
      ).some((l) => l.id === p.learnerId))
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
/**
 * The teacher only ever sees the masked address, so the sample keeps nothing more. A real backend
 * compares the full addresses of the start and the hand-in; the sample address never moves.
 */
function mockNetwork(): NetworkRecord {
  return { ipMasked: `${MOCK_NETWORK.PREFIX}${MOCK_NETWORK.MASK}`, ipChanged: false };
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
function responseSignature(responses: RuntimeResponse[]) {
  const answers = JSON.stringify(
    responses.map((r) => [
      r.revisionId,
      [...r.selectedOptionIds].sort(),
      r.text,
      ...(r.pairs ? [r.pairs] : []),
      ...(r.orderedIds ? [r.orderedIds] : []),
    ]),
  );
  return answers;
}
/** Case and spacing are not part of a short answer; accents are (Vietnamese and pinyin differ by them). */
const normaliseShortAnswer = (value: string) =>
  value.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase();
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
      (answer) => normaliseShortAnswer(answer) === normaliseShortAnswer(response.text),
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
    if (
      isLearnerSuspended(model, p.userId) ||
      !canRuntimeParticipate(model, session, p, actor) ||
      !acceptsWork(session, now)
    )
      return { ok: false, error: E.ACCESS };
    // A new attempt through the link needs the link to be on; a paper already begun can be finished.
    if (p.via !== undefined && !session.link.enabled && !owned.some((a) => a.state === S.ACTIVE))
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
      assessmentId: session.assessmentId,
      cohortId: p.cohortId ?? "",
      learnerUserId: p.userId ?? actor.institutionalLearnerId ?? actor.userId,
      learnerName: p.name ?? actor.name,
      startedAt: actor.now,
      expiresAt,
      submittedAt: null,
      revision: 1,
      state: S.ACTIVE,
      ...(actor.client ? { clientStart: actor.client } : {}),
      networkStart: mockNetwork(),
      integrityEvents: [],
      ...attemptOrderFor(model, session, id),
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
  if (command.kind === A.RECORD_LEAVE) {
    if (attempt.state !== S.ACTIVE) return { ok: false, error: E.STATE };
    const events = attempt.integrityEvents ?? [];
    // A replay of the same client event must not count twice.
    if (events.some((event) => event.id === command.event.id))
      return { ok: true, model, attemptId: attempt.id };
    // The revision stays: a leave is not an answer, and the open form is keyed on it.
    return {
      ok: true,
      attemptId: attempt.id,
      model: replaceAttempt(model, {
        ...attempt,
        integrityEvents: [
          ...events,
          { ...command.event, secondsAway: Math.max(0, Math.round(command.event.secondsAway)) },
        ],
      }),
    };
  }
  if (command.kind === A.SUBMIT && attempt.receipt) {
    const ordered = snapshot.questionRevisionIds.map((id) =>
      command.responses.find((r) => r.revisionId === id),
    );
    return ordered.every((r) => r !== undefined) &&
      command.responses.length === ordered.length &&
      responseSignature(ordered.filter((r) => r !== undefined)) === attempt.receipt.signature
      ? { ok: true, model, attemptId: attempt.id, receipt: attempt.receipt.id }
      : { ok: false, error: E.CONFLICT };
  }
  if (attempt.revision !== command.expectedRevision) return { ok: false, error: E.CONFLICT };
  if (attempt.state !== S.ACTIVE)
    return command.kind === A.RESUME
      ? { ok: true, model, attemptId: attempt.id }
      : { ok: false, error: E.STATE };
  const deadlineMs = attempt.expiresAt ? Date.parse(attempt.expiresAt) : null;
  const timeUpInGrace =
    command.kind === A.SUBMIT &&
    command.submitKind === SUBMIT_KINDS.TIME_UP &&
    deadlineMs !== null &&
    now - deadlineMs <= TIME_UP_GRACE_MS;
  if (!timeUpInGrace && ((deadlineMs !== null && now >= deadlineMs) || !acceptsWork(session, now)))
    return expire(model, attempt);
  const at =
    timeUpInGrace && deadlineMs !== null && now > deadlineMs ? new Date(deadlineMs).toISOString() : actor.now;
  if (!canRuntimeParticipate(model, session, p, actor)) return { ok: false, error: E.ACCESS };
  // A suspended student cannot hand in; the paper and everything already recorded stay.
  if (command.kind === A.SUBMIT && isLearnerSuspended(model, p.userId)) return { ok: false, error: E.ACCESS };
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
  const submissions: GradingSubmission[] = [];
  const answers = ordered.flatMap((response) => {
    if (!response) return [];
    const payload = resolveQuestionRevision(model, response.revisionId)?.revision.payload;
    if (!payload) return [];
    const submitting = command.kind === A.SUBMIT;
    const manualSubmissionId =
      submitting && payload.kind === QUESTION_KINDS.ESSAY
        ? `${attempt.id}:${response.revisionId}:submission`
        : null;
    if (manualSubmissionId)
      submissions.push({
        id: manualSubmissionId,
        revision: 1,
        source: structuredClone(session.source),
        sessionId: session.id,
        actorId: attempt.actorId ?? actor.userId,
        learnerUserId: attempt.learnerUserId,
        learnerName: attempt.learnerName,
        cohortId: attempt.cohortId,
        assessmentId: session.assessmentId,
        questionRevisionId: response.revisionId,
        rubricId: snapshot.rubricIds[response.revisionId] ?? "",
        submittedAt: at,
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
          signature: responseSignature(ordered.filter((r) => r !== undefined)),
        }
      : undefined;
  const next = replaceAttempt(model, {
    ...attempt,
    revision: (attempt.revision ?? 0) + 1,
    answers,
    state: command.kind === A.SUBMIT ? S.SUBMITTED : S.ACTIVE,
    submittedAt: command.kind === A.SUBMIT ? at : null,
    receipt,
    ...(command.kind === A.SUBMIT
      ? {
          submitKind: command.submitKind ?? SUBMIT_KINDS.MANUAL,
          ...(actor.client ? { clientEnd: actor.client } : {}),
          networkEnd: mockNetwork(),
        }
      : {}),
  });
  return {
    ok: true,
    attemptId: attempt.id,
    ...(receipt ? { receipt: receipt.id } : {}),
    model: { ...next, gradingSubmissions: [...next.gradingSubmissions, ...submissions] },
  };
}
