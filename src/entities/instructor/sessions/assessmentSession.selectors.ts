import { structuredResponseText } from "@/entities/learning/assessment/question.interactions";
import { latestSubmitted } from "@/entities/learning/revisions/revision.selectors";
import type { SessionRelease } from "./assessmentSession.types";
import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import { countedAttempt } from "@/entities/learning/assessment/countedAttempt.selectors";
import {
  deliverySnapshot,
  deliveryMaximum,
  questionMaximum,
  personalAudience,
} from "@/entities/learning/assessment/assessmentDelivery.selectors";
import { canReadStandaloneAssessment } from "@/entities/learning/assessment/assessmentDefinition.preview";
import {
  ATTEMPT_STATES,
  SESSION_LATE_POLICIES,
  SESSION_ASSISTANCE,
} from "@/entities/learning/assessment/assessmentRuntime.constants";
import { sumScorePoints, scorePoints } from "@/entities/learning/assessment/scoring";
import { optionsInOrder, questionsInOrder } from "@/entities/learning/assessment/attemptOrder.selectors";
import { isRichDocument } from "@/ui/editor/richText.document";
import { SESSION_CHECKS as CHECK } from "./assessmentSession.constants";
import { INSTRUCTOR_PERSONAS as P } from "../model/instructor.constants";
import { resolveQuestionRevision } from "../questions/questionAuthoring.selectors";
import { canReadSubmission, gradeTotal } from "../grading/grading.preview";
import {
  PARTICIPATION as PS,
  SESSION_STATES as S,
  SESSION_AUDIENCES as A,
  SESSION_DISCLOSURES as D,
  SESSION_CHANNELS,
  SESSION_MODES,
  SESSION_LIMITS as L,
  SESSION_PASSWORD_MAX,
} from "./assessmentSession.constants";
import { richAssetIds } from "@/ui/editor/richText.document";
import type { InstructorModel, InstructorPersona } from "../model/instructor.types";
import type {
  AssessmentSession,
  SessionSettings,
  SessionParticipant,
  SessionChannel,
} from "./assessmentSession.types";
export function canReadSession(
  model: InstructorModel,
  persona: InstructorPersona,
  session: AssessmentSession,
  userId?: string,
): boolean {
  return canReadStandaloneAssessment(model, session.source, { persona, userId, outcome: "success" });
}
export function canManageSession(persona: InstructorPersona): boolean {
  return persona === P.PERSONAL;
}
export function eligibleSessionLearners(
  model: InstructorModel,
  session: AssessmentSession,
  _persona: InstructorPersona,
) {
  return personalAudience(model, session);
}
export function audienceLearners(
  model: InstructorModel,
  session: AssessmentSession,
  settings: SessionSettings,
  persona: InstructorPersona,
) {
  return eligibleSessionLearners(model, session, persona).filter(
    (l) =>
      (!session.publishedAt || session.participants.some((p) => p.learnerId === l.id)) &&
      (settings.audience === A.ALL ||
        settings.audienceIds.includes(settings.audience === A.COHORTS ? l.cohortId : l.id)),
  );
}
export function sessionHasAttempts(session: AssessmentSession) {
  return session.participants.some((p) => p.started || p.attemptId);
}
export function participantAttempt(
  model: InstructorModel,
  session: AssessmentSession,
  p: SessionParticipant,
) {
  const learner = p.userId ? { learnerUserId: p.userId, cohortId: p.cohortId } : null;
  const source = deliverySnapshot(model, session);
  const attempt = model.assessmentAttempts.find(
    (a) =>
      a.id === p.attemptId &&
      a.learnerUserId === learner?.learnerUserId &&
      a.cohortId === learner?.cohortId &&
      a.assessmentId === session.assessmentId &&
      a.sessionId === session.id &&
      JSON.stringify(a.source) === JSON.stringify(session.source),
  );
  if (
    !source ||
    !attempt ||
    attempt.state === ATTEMPT_STATES.ACTIVE ||
    attempt.state === ATTEMPT_STATES.EXPIRED ||
    attempt.answers.length !== source.questionRevisionIds.length ||
    new Set(attempt.answers.map((a) => a.revisionId)).size !== attempt.answers.length
  )
    return null;
  return attempt.answers.every(
    (a) =>
      source.questionRevisionIds.includes(a.revisionId) &&
      (!a.manualSubmissionId ||
        model.gradingSubmissions.some(
          (sub) =>
            sub.id === a.manualSubmissionId &&
            sub.learnerUserId === attempt.learnerUserId &&
            sub.cohortId === attempt.cohortId &&
            sub.assessmentId === session.assessmentId &&
            sub.questionRevisionId === a.revisionId &&
            sub.sessionId === session.id,
        )),
  )
    ? attempt
    : null;
}
export function participantResult(
  model: InstructorModel,
  session: AssessmentSession,
  p: SessionParticipant,
  pinned?: SessionRelease,
) {
  const attempt = participantAttempt(model, session, p);
  if (!attempt) return null;
  const gradeRefs: NonNullable<SessionRelease["gradeRefs"]> = {};
  const gradeFor = (rootId: string) => {
    const ref = pinned?.gradeRefs?.[rootId];
    const submission = pinned
      ? model.gradingSubmissions.find(
          (s) => s.id === ref?.submissionId && (s.id === rootId || s.revisionInfo?.rootId === rootId),
        )
      : latestSubmitted(model, rootId);
    const grade = pinned ? submission?.grades.find((g) => g.id === ref?.gradeId) : submission?.grades.at(-1);
    if (submission && grade) gradeRefs[rootId] = { submissionId: submission.id, gradeId: grade.id };
    return grade;
  };
  const values = attempt.answers.map((a) =>
    a.manualSubmissionId ? gradeFor(a.manualSubmissionId) : a.points,
  );
  const pending = values.some((v) => v === null || v === undefined);
  const score = sumScorePoints(values.map((v) => (typeof v === "number" ? v : v ? gradeTotal(v) : 0))) ?? 0;
  const signature = JSON.stringify([attempt.id, attempt.answers, values]);
  return { attempt, pending, score, signature, gradeRefs };
}
/**
 * The release the student is reading: the newest one of the attempt. A later regrade or policy
 * change does not take it back; only releasing again replaces it.
 */
function standingRelease(
  session: AssessmentSession,
  p: SessionParticipant,
  current: ReturnType<typeof participantResult>,
) {
  return session.releases.findLast(
    (r) =>
      r.learnerId === p.learnerId &&
      (r.attemptId ? r.attemptId === current?.attempt.id : r.signature === current?.signature),
  );
}
/** When the result the participant can see was released to them, or undefined before any release. */
export function participantReleasedAt(
  model: InstructorModel,
  session: AssessmentSession,
  p: SessionParticipant,
): string | undefined {
  return standingRelease(session, p, participantResult(model, session, p))?.at;
}
export function participationStatus(
  model: InstructorModel,
  session: AssessmentSession,
  p: SessionParticipant,
) {
  if (p.invalidated) return PS.INVALIDATED;
  if (p.restricted) return PS.RESTRICTED;
  const result = participantResult(model, session, p);
  if (result) {
    if (result.pending) return PS.PENDING;
    const own = session.releases.filter((r) => r.learnerId === p.learnerId);
    if (own.some((r) => r.signature === result.signature && r.policyRevision === session.policyRevision))
      return PS.RELEASED;
    const standing = standingRelease(session, p, result);
    return standing && standing.signature !== result.signature ? PS.CHANGED : PS.READY;
  }
  if (
    p.attemptId &&
    model.assessmentAttempts.find((a) => a.id === p.attemptId)?.state === ATTEMPT_STATES.ACTIVE
  )
    return PS.IN_PROGRESS;
  if (model.assessmentAttempts.find((a) => a.id === p.attemptId)?.state === ATTEMPT_STATES.EXPIRED)
    return PS.EXPIRED;
  if (p.attemptId) return PS.SUBMITTED;
  if (p.started) return PS.IN_PROGRESS;
  // A cancelled round was called off, so nobody missed it.
  return session.state === S.CLOSED || session.state === S.ARCHIVED ? PS.ABSENT : PS.NOT_STARTED;
}
/** Every paper this seat has handed in and that still stands, oldest first. */
export function participantPapers(model: InstructorModel, session: AssessmentSession, p: SessionParticipant) {
  const ids = new Set([...(p.attemptIds ?? []), ...(p.attemptId ? [p.attemptId] : [])]);
  return [...ids].flatMap((attemptId) => {
    const result = participantResult(model, session, { ...p, attemptId });
    return result && result.attempt.state !== ATTEMPT_STATES.INVALIDATED ? [result] : [];
  });
}
/** The paper whose score counts for this seat, among those fully graded. */
export function countedPaper(model: InstructorModel, session: AssessmentSession, p: SessionParticipant) {
  if (p.invalidated || p.restricted) return null;
  return (
    countedAttempt(participantPapers(model, session, p), (paper) => (paper.pending ? null : paper.score)) ??
    null
  );
}
/** A seat with a paper in, including one whose holder has since started another attempt. */
export function hasHandedIn(model: InstructorModel, session: AssessmentSession, p: SessionParticipant) {
  const status = participationStatus(model, session, p);
  if (status === PS.INVALIDATED || status === PS.RESTRICTED) return false;
  return SUBMITTED_STATUSES.has(status) || participantPapers(model, session, p).length > 0;
}
/**
 * The paper a seat's summary leads with: the latest while it waits for marking, else the counted one.
 */
export function paperToOpen(model: InstructorModel, session: AssessmentSession, p: SessionParticipant) {
  const latest = participantResult(model, session, p);
  if (latest?.pending) return latest;
  return countedPaper(model, session, p) ?? latest ?? participantPapers(model, session, p).at(-1) ?? null;
}
export function sessionMaximum(model: InstructorModel, session: AssessmentSession) {
  return deliveryMaximum(model, session);
}
/** Rounds stored before the setting existed opened their results at once only in practice. */
export const releasesAtHandIn = (settings: SessionSettings) =>
  settings.releaseAtHandIn ?? settings.mode === SESSION_MODES.PRACTICE;

/** Whether the exam has a set of true/false statements, which the teacher may have marked in parts. */
export const hasStatementSet = (model: InstructorModel, session: AssessmentSession) =>
  deliverySnapshot(model, session)?.questionRevisionIds.some(
    (id) => resolveQuestionRevision(model, id)?.revision.payload.statementGroup,
  ) ?? false;

/** Statuses of a learner who has handed the paper in, whatever its grading stage. */
export const SUBMITTED_STATUSES: ReadonlySet<string> = new Set([
  PS.SUBMITTED,
  PS.PENDING,
  PS.READY,
  PS.RELEASED,
  PS.CHANGED,
]);

/** A seat's score as the teacher counts it, released or not; null while nothing is fully marked. */
export function gradedPaper(model: InstructorModel, session: AssessmentSession, p: SessionParticipant) {
  const paper = countedPaper(model, session, p);
  return paper ? { score: paper.score, maximum: sessionMaximum(model, session) } : null;
}
export type GradedPaper = NonNullable<ReturnType<typeof gradedPaper>>;
/**
 * The teacher's average everywhere: the mean share (0..1) of the maximum, every graded paper counting
 * once, unreleased ones included. Dictation is not a paper and never enters it.
 */
export function averageShare(papers: readonly GradedPaper[]): number | null {
  const shares = papers.flatMap((paper) => (paper.maximum > 0 ? [paper.score / paper.maximum] : []));
  return shares.length ? shares.reduce((sum, share) => sum + share, 0) / shares.length : null;
}

/** How far a round has come: who handed in, what still needs the teacher, and the class average. */
export function sessionProgress(model: InstructorModel, session: AssessmentSession) {
  let submitted = 0,
    pending = 0,
    ready = 0;
  const papers: GradedPaper[] = [];
  // Nothing of a cancelled round can be graded or released any more, so none of it is waiting.
  const cancelled = session.state === S.CANCELLED;
  for (const p of session.participants) {
    const status = participationStatus(model, session, p);
    if (!hasHandedIn(model, session, p)) continue;
    submitted += 1;
    if (!cancelled && status === PS.PENDING) pending += 1;
    if (!cancelled && (status === PS.READY || status === PS.CHANGED)) ready += 1;
    const paper = gradedPaper(model, session, p);
    if (paper) papers.push(paper);
  }
  const share = averageShare(papers),
    maximum = sessionMaximum(model, session);
  return {
    participants: session.participants.length,
    submitted,
    pending,
    ready,
    papers,
    average: share === null ? null : share * maximum,
    maximum,
  };
}
export function allowedDisclosures(
  model: InstructorModel,
  session: AssessmentSession,
  p: SessionParticipant,
): Record<SessionChannel, boolean> {
  const result = participantResult(model, session, p),
    closed = session.state === S.CLOSED || session.state === S.ARCHIVED;
  return Object.fromEntries(
    SESSION_CHANNELS.map((channel) => {
      const rule = session.settings.disclosure[channel];
      const eligible = Boolean(
        result && !result.pending && !p.invalidated && !p.restricted && session.state !== S.CANCELLED,
      );
      const keySafe = !(
        session.settings.mode === SESSION_MODES.EXAM &&
        !closed &&
        (channel === "answers" || channel === "explanations")
      );
      return [
        channel,
        eligible &&
          keySafe &&
          rule !== D.NEVER &&
          (rule === D.FINAL ||
            (rule === D.CLOSED && closed) ||
            (rule === D.THRESHOLD && (result?.score ?? -1) >= session.settings.threshold)),
      ];
    }),
  ) as Record<SessionChannel, boolean>;
}
/** Release projection omits withheld fields entirely; the view never receives a hidden answer key. */
export function releasedParticipantView(
  model: InstructorModel,
  persona: InstructorPersona,
  session: AssessmentSession,
  p: SessionParticipant,
  userId?: string,
) {
  if (!canReadSession(model, persona, session, userId) || !canManageSession(persona)) return null;
  return participantReleaseProjection(model, session, p);
}
export function participantReleaseProjection(
  model: InstructorModel,
  session: AssessmentSession,
  p: SessionParticipant,
) {
  const current = participantResult(model, session, p);
  const release = standingRelease(session, p, current);
  const result = release?.gradeRefs ? participantResult(model, session, p, release) : current;
  if (!result || !release || result.pending || p.invalidated || p.restricted || session.state === S.CANCELLED)
    return null;
  // A released paper reads in the order the student saw, so numbers match what they remember.
  const seen = questionsInOrder(result.attempt, result.attempt.answers);
  // What was opened at release time stays open; today's policy applies from the next release.
  const available = (channel: SessionChannel) => release.channels[channel];
  const gradeOf = (a: (typeof result.attempt.answers)[number]) =>
    a.manualSubmissionId
      ? model.gradingSubmissions
          .find((s) => s.id === result.gradeRefs[a.manualSubmissionId ?? ""]?.submissionId)
          ?.grades.find((g) => g.id === result.gradeRefs[a.manualSubmissionId ?? ""]?.gradeId)
      : undefined;
  const pointsOf = (a: (typeof result.attempt.answers)[number]) => {
    const grade = gradeOf(a);
    return a.manualSubmissionId ? (grade ? gradeTotal(grade) : null) : a.points;
  };
  const canRevealAnswer = (a: (typeof result.attempt.answers)[number]) => {
    if (!(release.hideIncorrectAnswers ?? session.settings.hideIncorrectAnswers)) return true;
    const points = pointsOf(a);
    return (
      points !== null && points >= questionMaximum(model, deliverySnapshot(model, session), a.revisionId)
    );
  };
  return {
    score: available("score") ? result.score : undefined,
    responses: available("responses")
      ? seen.map((a) => {
          const payload = resolveQuestionRevision(model, a.revisionId)?.revision.payload;
          return {
            revisionId: a.revisionId,
            // The lettered choices as this student saw them: the result page marks the pick on them.
            ...(payload ? { kind: payload.kind } : {}),
            choices: payload
              ? optionsInOrder(result.attempt, a.revisionId, payload.options).map((o) => ({
                  id: o.id,
                  text: o.text,
                }))
              : [],
            text: a.manualSubmissionId
              ? (model.gradingSubmissions.find(
                  (s) => s.id === result.gradeRefs[a.manualSubmissionId ?? ""]?.submissionId,
                )?.response ?? a.text)
              : a.text,
            structuredText: structuredResponseText(
              resolveQuestionRevision(model, a.revisionId)?.revision.payload,
              a,
            ),
            ...(a.pairs ? { pairs: structuredClone(a.pairs) } : {}),
            ...(a.orderedIds ? { orderedIds: [...a.orderedIds] } : {}),
            options: [...a.selectedOptionIds],
          };
        })
      : undefined,
    answers: available("answers")
      ? seen.filter(canRevealAnswer).map((a) => {
          const payload = resolveQuestionRevision(model, a.revisionId)?.revision.payload;
          // The question travels with its key, so a released paper can be replayed as review games.
          return {
            revisionId: a.revisionId,
            ...(payload
              ? {
                  kind: payload.kind,
                  prompt: payload.prompt,
                  choices: optionsInOrder(result.attempt, a.revisionId, payload.options).map((o) => ({
                    id: o.id,
                    text: o.text,
                  })),
                }
              : {}),
            options: [
              ...(payload?.correctOptionIds ?? (payload?.correctOptionId ? [payload.correctOptionId] : [])),
            ],
            accepted: [...(payload?.acceptedAnswers ?? [])],
            structuredText: structuredResponseText(payload, {
              pairs: payload?.matching?.answer,
              orderedIds: payload?.ordering?.answer,
            }),
            ...(payload?.matching ? { pairs: structuredClone(payload.matching.answer) } : {}),
            ...(payload?.ordering ? { orderedIds: [...payload.ordering.answer] } : {}),
          };
        })
      : undefined,
    // What each question earned: the points follow the answer-key rule (they would give the key away),
    // the teacher's written feedback follows the score.
    outcomes: available("score")
      ? seen.map((a) => {
          const feedback = gradeOf(a)?.feedback;
          return {
            revisionId: a.revisionId,
            prompt: resolveQuestionRevision(model, a.revisionId)?.revision.payload.prompt ?? "",
            maximum: questionMaximum(model, deliverySnapshot(model, session), a.revisionId),
            ...(available("answers") && canRevealAnswer(a) ? { points: pointsOf(a) ?? 0 } : {}),
            ...(feedback ? { feedback } : {}),
          };
        })
      : undefined,
    explanations: available("explanations")
      ? seen.filter(canRevealAnswer).map((a) => ({
          revisionId: a.revisionId,
          text: resolveQuestionRevision(model, a.revisionId)?.revision.payload.rationale ?? "",
        }))
      : undefined,
  };
}
export function sessionPreflight(
  model: InstructorModel,
  session: AssessmentSession,
  persona: InstructorPersona,
) {
  const settings = session.settings,
    errors: (typeof CHECK)[keyof typeof CHECK][] = [];
  const snapshot = deliverySnapshot(model, session);
  if (
    !snapshot ||
    !snapshot.questionRevisionIds.length ||
    snapshot.questionRevisionIds.some((id) => {
      const q = resolveQuestionRevision(model, id);
      if (!q) return true;
      if (q.revision.payload.kind !== QUESTION_KINDS.ESSAY) return false;
      const rubricId = snapshot.rubricIds[id];
      const rubric = model.gradingRubrics.find(
        (item) => item.id === rubricId && item.questionRevisionId === id,
      );
      const units = snapshot.pointUnits[id];
      return (
        !rubric ||
        units === undefined ||
        sumScorePoints(rubric.criteria.map((item) => item.max)) !== scorePoints(units)
      );
    })
  )
    errors.push(CHECK.SOURCE);
  if (
    !settings.name.trim() ||
    settings.name.length > L.TITLE ||
    !Object.values(SESSION_MODES).includes(settings.mode)
  )
    errors.push(CHECK.NAME);
  if (
    !Object.values(A).includes(settings.audience) ||
    !(session.publishedAt
      ? session.participants.length
      : audienceLearners(model, session, settings, persona).length) ||
    new Set(settings.audienceIds).size !== settings.audienceIds.length ||
    (settings.audience !== A.ALL &&
      settings.audienceIds.some(
        (id) =>
          !(
            session.publishedAt
              ? session.participants.map((p) => ({ id: p.learnerId, cohortId: p.cohortId }))
              : eligibleSessionLearners(model, session, persona)
          ).some((l) => (settings.audience === A.COHORTS ? l.cohortId : l.id) === id),
      ))
  )
    errors.push(CHECK.AUDIENCE);
  if (
    Boolean(settings.opensAt) !== Boolean(settings.closesAt) ||
    (settings.opensAt &&
      (!Number.isFinite(Date.parse(settings.opensAt)) ||
        !Number.isFinite(Date.parse(settings.closesAt)) ||
        Date.parse(settings.opensAt) >= Date.parse(settings.closesAt)))
  )
    errors.push(CHECK.WINDOW);
  if (
    !Object.values(SESSION_LATE_POLICIES).includes(settings.lateSubmission) ||
    !Object.values(SESSION_ASSISTANCE).includes(settings.assistance) ||
    (settings.mode === SESSION_MODES.EXAM && settings.assistance !== SESSION_ASSISTANCE.DISABLED) ||
    (settings.dueAt &&
      (!Number.isFinite(Date.parse(settings.dueAt)) ||
        !settings.closesAt ||
        Date.parse(settings.dueAt) > Date.parse(settings.closesAt) ||
        (settings.opensAt && Date.parse(settings.dueAt) <= Date.parse(settings.opensAt))))
  )
    errors.push(CHECK.WINDOW);
  if (
    (settings.durationMinutes !== null &&
      (!Number.isInteger(settings.durationMinutes) ||
        settings.durationMinutes < 1 ||
        settings.durationMinutes > L.DURATION)) ||
    (settings.maxAttempts !== null &&
      (!Number.isInteger(settings.maxAttempts) ||
        settings.maxAttempts < 1 ||
        settings.maxAttempts > L.ATTEMPTS)) ||
    (settings.autoSubmitAfterLeaves !== null &&
      (!Number.isInteger(settings.autoSubmitAfterLeaves) ||
        settings.autoSubmitAfterLeaves < 1 ||
        settings.autoSubmitAfterLeaves > L.LEAVES))
  )
    errors.push(CHECK.LIMITS);
  if (
    typeof settings.hideIncorrectAnswers !== "boolean" ||
    !Number.isFinite(settings.threshold) ||
    settings.threshold < 0 ||
    settings.threshold > sessionMaximum(model, session) ||
    SESSION_CHANNELS.some((c) => !Object.values(D).includes(settings.disclosure[c]))
  )
    errors.push(CHECK.DISCLOSURE);
  if (!settings.delivery.keyboards.length || settings.delivery.password.length > SESSION_PASSWORD_MAX)
    errors.push(CHECK.DELIVERY);
  if (
    [settings.instructions, settings.notice].some((doc) => !isRichDocument(doc) || richAssetIds(doc).length)
  )
    errors.push(CHECK.RESOURCES);
  return errors;
}
export function manualSessionSubmission(
  model: InstructorModel,
  persona: InstructorPersona,
  session: AssessmentSession,
  p: SessionParticipant,
  userId?: string,
) {
  return (
    participantAttempt(model, session, p)?.answers.flatMap((answer) => {
      const submission = answer.manualSubmissionId
        ? latestSubmitted(model, answer.manualSubmissionId)
        : undefined;
      return submission && canReadSubmission(model, persona, submission, userId) ? [submission] : [];
    }) ?? []
  );
}

export function sessionParticipantProfile(
  _model: InstructorModel,
  _session: AssessmentSession,
  p: SessionParticipant,
) {
  return p.userId && p.cohortId
    ? {
        id: p.learnerId,
        learnerUserId: p.userId,
        name: p.name ?? p.alias,
        cohortId: p.cohortId,
        email: p.email ?? "",
        via: p.via,
      }
    : null;
}
