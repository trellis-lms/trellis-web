import type { ClientLabel } from "@/shared/lib/clientLabel";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { ReviewAttempt } from "@/entities/instructor/assessmentReview/assessmentReview.types";
import type { GradingSubmission } from "@/entities/instructor/grading/grading.types";
import type {
  AssessmentSession,
  SessionParticipant,
} from "@/entities/instructor/sessions/assessmentSession.types";
import {
  allowedDisclosures,
  participantResult,
  releasesAtHandIn,
} from "@/entities/instructor/sessions/assessmentSession.selectors";
import { SESSION_CHANNELS } from "@/entities/instructor/sessions/assessmentSession.constants";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { QUESTION_KINDS } from "../studio/studio.constants";
import { structuredAnswerCorrect } from "./question.interactions";
import { deliverySnapshot } from "./assessmentDelivery.selectors";
import { scorePoints, statementShare } from "./scoring";
import { STATEMENT_SCORING, type StatementScoring } from "./scoring.constants";
import { normalizeShortAnswer } from "./shortAnswer.utils";
import { isPastDeadline } from "./assessmentDeadline";
import { ATTEMPT_STATES as S, MOCK_NETWORK, SUBMIT_KINDS } from "./assessmentRuntime.constants";
import type { NetworkRecord, RuntimeResponse, SubmitKind } from "./assessmentRuntime.types";

/**
 * The teacher only ever sees the masked address, so the sample keeps nothing more. A real backend
 * compares the full addresses of the start and the hand-in; the sample address never moves.
 */
export function mockNetwork(): NetworkRecord {
  return { ipMasked: `${MOCK_NETWORK.PREFIX}${MOCK_NETWORK.MASK}`, ipChanged: false };
}

export function replaceAttempt(model: InstructorModel, attempt: ReviewAttempt): InstructorModel {
  return {
    ...model,
    assessmentAttempts: model.assessmentAttempts.map((a) => (a.id === attempt.id ? attempt : a)),
  };
}

export function responseSignature(responses: RuntimeResponse[]) {
  return JSON.stringify(
    responses.map((r) => [
      r.revisionId,
      [...r.selectedOptionIds].sort(),
      r.text,
      ...(r.pairs ? [r.pairs] : []),
      ...(r.orderedIds ? [r.orderedIds] : []),
    ]),
  );
}

/** Objective evaluation uses stable option IDs and integer hundredths from the pinned delivery. */
function objectiveUnits(
  payload: NonNullable<ReturnType<typeof resolveQuestionRevision>>["revision"]["payload"],
  response: RuntimeResponse,
  maximum: number,
  statementScoring: StatementScoring | undefined,
) {
  if (payload.kind === QUESTION_KINDS.MATCHING || payload.kind === QUESTION_KINDS.ORDERING)
    return structuredAnswerCorrect(payload, response) ? maximum : 0;
  if (payload.kind === QUESTION_KINDS.ESSAY) return null;
  if (payload.kind === QUESTION_KINDS.SHORT_ANSWER)
    return payload.acceptedAnswers.some(
      (answer) => normalizeShortAnswer(answer) === normalizeShortAnswer(response.text),
    )
      ? maximum
      : 0;
  if (payload.statementGroup && statementScoring === STATEMENT_SCORING.PARTIAL) {
    // The sample paper has one box per statement: ticked means true, left empty means false.
    const right = payload.options.filter(
      ({ id }) => response.selectedOptionIds.includes(id) === (payload.correctOptionIds ?? []).includes(id),
    ).length;
    return Math.round(maximum * statementShare(right, payload.options.length));
  }
  const expected =
    payload.kind === QUESTION_KINDS.MULTI_CHOICE
      ? (payload.correctOptionIds ?? [])
      : [payload.correctOptionId];
  return expected.length === response.selectedOptionIds.length &&
    expected.every((id) => response.selectedOptionIds.includes(id))
    ? maximum
    : 0;
}

/**
 * When the teacher lets results show at once, a paper with nothing left to mark is released the
 * moment it is handed in; the round's rules still decide which parts are open.
 */
function releaseAtHandIn(
  model: InstructorModel,
  sessionId: string,
  learnerId: string,
  attemptId: string,
  at: string,
): InstructorModel {
  const session = model.assessmentSessions.find((item) => item.id === sessionId);
  const row = session?.participants.find((item) => item.learnerId === learnerId);
  if (!session || !row || !releasesAtHandIn(session.settings)) return model;
  const seat = { ...row, attemptId };
  const paper = participantResult(model, session, seat);
  const channels = allowedDisclosures(model, session, seat);
  if (!paper || paper.pending || !SESSION_CHANNELS.some((channel) => channels[channel])) return model;
  const release = {
    learnerId,
    signature: paper.signature,
    attemptId,
    gradeRefs: paper.gradeRefs,
    policyRevision: session.policyRevision,
    channels,
    hideIncorrectAnswers: session.settings.hideIncorrectAnswers,
    at,
  };
  return {
    ...model,
    assessmentSessions: model.assessmentSessions.map((item) =>
      item === session ? { ...session, releases: [...session.releases, release] } : item,
    ),
  };
}

export type HandIn = {
  session: AssessmentSession;
  seat: SessionParticipant;
  attempt: ReviewAttempt;
  /** One per question of the delivery, in its order. */
  responses: RuntimeResponse[];
  /** Who is recorded as the author of the essay submissions. */
  actorId: string;
  /** Absent for a save: the answers are kept and the paper stays open. */
  submit?: { at: string; kind: SubmitKind; client?: ClientLabel };
};

/** Stores the answers, and on hand-in grades them. Null when an essay has nothing to be graded on. */
export function writeAnswers(
  model: InstructorModel,
  { session, seat, attempt, responses, actorId, submit }: HandIn,
): { model: InstructorModel; receipt?: string } | null {
  const snapshot = deliverySnapshot(model, session);
  if (!snapshot) return null;
  const submissions: GradingSubmission[] = [];
  const answers = responses.flatMap((response) => {
    const payload = resolveQuestionRevision(model, response.revisionId)?.revision.payload;
    if (!payload) return [];
    const manualSubmissionId =
      submit && payload.kind === QUESTION_KINDS.ESSAY
        ? `${attempt.id}:${response.revisionId}:submission`
        : null;
    if (manualSubmissionId && submit)
      submissions.push({
        id: manualSubmissionId,
        revision: 1,
        source: structuredClone(session.source),
        sessionId: session.id,
        actorId: attempt.actorId ?? actorId,
        learnerUserId: attempt.learnerUserId,
        learnerName: attempt.learnerName,
        cohortId: attempt.cohortId,
        assessmentId: session.assessmentId,
        questionRevisionId: response.revisionId,
        rubricId: snapshot.rubricIds[response.revisionId] ?? "",
        submittedAt: submit.at,
        response: response.text,
        attachments: [],
        grades: [],
      });
    const units = submit
      ? objectiveUnits(
          payload,
          response,
          snapshot.pointUnits[response.revisionId] ?? 0,
          session.settings.statementScoring,
        )
      : null;
    return [
      {
        ...response,
        selectedOptionIds: [...response.selectedOptionIds],
        points: units === null ? null : scorePoints(units),
        manualSubmissionId,
      },
    ];
  });
  if (submissions.some((sub) => !sub.rubricId)) return null;
  const receipt = submit
    ? { id: `${attempt.id}:receipt`, signature: responseSignature(responses) }
    : undefined;
  const stored = replaceAttempt(model, {
    ...attempt,
    revision: (attempt.revision ?? 0) + 1,
    answers,
    state: submit ? S.SUBMITTED : S.ACTIVE,
    submittedAt: submit?.at ?? null,
    receipt,
    ...(submit
      ? {
          submitKind: submit.kind,
          ...(submit.client ? { clientEnd: submit.client } : {}),
          networkEnd: mockNetwork(),
        }
      : {}),
  });
  const next = { ...stored, gradingSubmissions: [...stored.gradingSubmissions, ...submissions] };
  return {
    model: submit ? releaseAtHandIn(next, session.id, seat.learnerId, attempt.id, submit.at) : next,
    ...(receipt ? { receipt: receipt.id } : {}),
  };
}

/**
 * An open paper past its deadline and the grace period is handed in with the answers saved before
 * it, as at the deadline. `nowFor` is the clock each attempt runs on.
 */
export function handInDueAttempts(
  model: InstructorModel,
  nowFor: (attemptId: string) => string,
  sessionId?: string,
): InstructorModel {
  return model.assessmentAttempts
    .filter((attempt) => (!sessionId || attempt.sessionId === sessionId) && isPastDeadline(attempt, nowFor))
    .reduce((current, attempt) => {
      const session = current.assessmentSessions.find((item) => item.id === attempt.sessionId);
      const seat = session?.participants.find(
        (row) => row.attemptId === attempt.id || row.attemptIds?.includes(attempt.id),
      );
      if (!session || !seat || !attempt.expiresAt) return current;
      const responses = attempt.answers.map(
        ({ points: _points, manualSubmissionId: _submission, ...saved }) => saved,
      );
      const written = writeAnswers(current, {
        session,
        seat,
        attempt,
        responses,
        actorId: attempt.actorId ?? attempt.learnerUserId,
        submit: { at: attempt.expiresAt, kind: SUBMIT_KINDS.TIME_UP },
      });
      return written?.model ?? current;
    }, model);
}
