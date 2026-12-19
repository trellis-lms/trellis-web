import { classroomClass } from "@/entities/learning/classroom/classroom.access";
import { CLASSROOM_LIMITS } from "@/entities/learning/classroom/classroom.constants";
import { structuredResponseText } from "@/entities/learning/assessment/question.interactions";
import { packQuestionIds } from "@/entities/learning/studyPacks/studyPack.sources";
import { latestSubmitted } from "@/entities/learning/revisions/revision.selectors";
import type { SessionRelease } from "./assessmentSession.types";
import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import { ASSESSMENT_SOURCE_KINDS as SOURCE } from "@/entities/learning/assessment/assessmentDefinition.constants";
import {
  deliverySnapshot,
  deliveryMaximum,
  personalAudience,
} from "@/entities/learning/assessment/assessmentDelivery.selectors";
import { canReadStandaloneAssessment } from "@/entities/learning/assessment/assessmentDefinition.preview";
import {
  ATTEMPT_STATES,
  SESSION_LATE_POLICIES,
  SESSION_ASSISTANCE,
} from "@/entities/learning/assessment/assessmentRuntime.constants";
import { sumScorePoints, scorePoints } from "@/entities/learning/assessment/scoring";
import { isRichDocument } from "@/ui/editor/richText.document";
import { SESSION_CHECKS as CHECK } from "./assessmentSession.constants";
import { COURSE_VERSION_STATES } from "../courses/courseVersion.constants";
import { INSTRUCTOR_PERSONAS as P } from "../model/instructor.constants";
import { instructorCanReadCourse } from "../model/instructor.preview";
import { LEARNER_STATES } from "../learners/learnerManagement.constants";
import { canReadTeachingCohort } from "../groups/teachingGroups.preview";
import { resolveQuestionRevision } from "../questions/questionAuthoring.selectors";
import { canReadSubmission, gradeTotal } from "../grading/grading.preview";
import {
  PARTICIPATION as PS,
  SESSION_STATES as S,
  SESSION_AUDIENCES as A,
  SESSION_DISCLOSURES as D,
  SESSION_CHANNELS,
  SESSION_MODES,
  SESSION_TIMEZONE,
  SESSION_LIMITS as L,
  SESSION_PASSWORD_MAX,
} from "./assessmentSession.constants";
import { validAuthoringDocument } from "../courses/authoringDocument.preview";
import { richAssetIds } from "@/ui/editor/richText.document";
import type { InstructorModel, InstructorPersona } from "../model/instructor.types";
import type {
  AssessmentSession,
  SessionSettings,
  SessionParticipant,
  SessionChannel,
} from "./assessmentSession.types";
export function sessionSource(
  model: InstructorModel,
  session: Pick<AssessmentSession, "courseSlug" | "versionId" | "assessmentId" | "source">,
) {
  if (
    session.source.kind !== SOURCE.COURSE ||
    session.source.courseSlug !== session.courseSlug ||
    session.source.versionId !== session.versionId ||
    session.source.assessmentId !== session.assessmentId
  )
    return null;
  const course = model.courses.find((c) => c.course.slug === session.courseSlug);
  const version = course?.versioning.history.find(
    (v) => v.id === session.versionId && v.state === COURSE_VERSION_STATES.PUBLISHED,
  );
  const assessment = version?.content.assessments.find((a) => a.id === session.assessmentId);
  return course && version && assessment ? { course, version, assessment } : null;
}
export function canReadSession(
  model: InstructorModel,
  persona: InstructorPersona,
  session: AssessmentSession,
  userId?: string,
): boolean {
  if (session.source.kind === SOURCE.CLASSROOM)
    return (
      session.source.ownerId === userId &&
      Boolean(
        classroomClass(model, session.classId ?? "", {
          userId: userId ?? "",
          name: "",
          now: "",
          available: true,
          persona,
          outcome: "success",
        }),
      )
    );
  if (session.source.kind === SOURCE.WORKBOOK) {
    const source = deliverySnapshot(model, session);
    return !session.source.practiceOwnerId && source?.ownerId === userId && persona === P.PERSONAL;
  }
  if (session.source.kind === SOURCE.STANDALONE)
    return canReadStandaloneAssessment(model, session.source, { persona, userId, outcome: "success" });
  if (session.source.kind === SOURCE.PACK || session.source.kind === SOURCE.PERSONAL) return false;
  const source = sessionSource(model, session);
  return Boolean(source && instructorCanReadCourse(persona, source.course) && persona === P.PERSONAL);
}
export function canManageSession(persona: InstructorPersona): boolean {
  return persona === P.PERSONAL;
}
export function eligibleSessionLearners(
  model: InstructorModel,
  session: AssessmentSession,
  persona: InstructorPersona,
) {
  if (
    session.source.kind === SOURCE.PACK ||
    session.source.kind === SOURCE.PERSONAL ||
    (session.source.kind === SOURCE.WORKBOOK && session.source.practiceOwnerId)
  )
    return session.participants.flatMap((p) =>
      p.userId ? [{ id: p.learnerId, learnerUserId: p.userId, name: p.name ?? "", cohortId: "" }] : [],
    );
  if (session.source.kind === SOURCE.CLASSROOM) {
    const source = session.source,
      cohort = classroomClass(model, session.classId ?? "", {
        userId: source.ownerId,
        name: "",
        now: "",
        available: true,
        persona,
        outcome: "success",
      });
    return cohort
      ? cohort.members
          .filter((m) => m.id !== cohort.instructorId)
          .map((m) => ({
            id: `${cohort.id}:${m.id}`,
            learnerUserId: m.id,
            name: m.name,
            cohortId: cohort.id,
          }))
      : [];
  }
  if (session.source.kind === SOURCE.STANDALONE || session.source.kind === SOURCE.WORKBOOK)
    return personalAudience(model, session);
  return model.managedLearners.filter(
    (l) =>
      l.courseSlug === session.courseSlug &&
      l.versionId === session.versionId &&
      l.state === LEARNER_STATES.ACTIVE &&
      model.teachingCohorts.some(
        (c) =>
          c.id === l.cohortId &&
          c.members.some((m) => m.id === l.learnerUserId) &&
          canReadTeachingCohort(persona, c),
      ),
  );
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
  const learner =
    session.source.kind !== SOURCE.COURSE
      ? p.userId
        ? { learnerUserId: p.userId, cohortId: p.cohortId }
        : null
      : model.managedLearners.find(
          (l) =>
            l.id === p.learnerId && l.courseSlug === session.courseSlug && l.versionId === session.versionId,
        );
  const source = deliverySnapshot(model, session);
  const attempt = model.assessmentAttempts.find(
    (a) =>
      a.id === p.attemptId &&
      a.learnerUserId === learner?.learnerUserId &&
      a.cohortId === learner?.cohortId &&
      a.assessmentId === session.assessmentId &&
      (session.source.kind !== SOURCE.COURSE
        ? a.sessionId === session.id && JSON.stringify(a.source) === JSON.stringify(session.source)
        : a.courseSlug === session.courseSlug && a.versionId === session.versionId),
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
            (session.source.kind !== SOURCE.COURSE
              ? sub.sessionId === session.id
              : sub.courseSlug === session.courseSlug && sub.courseVersionId === session.versionId),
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
  const pending = values.some(
    (v, index) =>
      (v === null || v === undefined) &&
      !(
        (session.source.kind === SOURCE.PACK ||
          session.source.kind === SOURCE.PERSONAL ||
          (session.source.kind === SOURCE.WORKBOOK && session.source.practiceOwnerId)) &&
        resolveQuestionRevision(model, attempt.answers[index]?.revisionId ?? "")?.revision.payload.kind ===
          QUESTION_KINDS.ESSAY
      ),
  );
  const score = sumScorePoints(values.map((v) => (typeof v === "number" ? v : v ? gradeTotal(v) : 0))) ?? 0;
  const signature = JSON.stringify([attempt.id, attempt.answers, values]);
  return { attempt, pending, score, signature, gradeRefs };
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
    return session.releases.some(
      (r) =>
        r.learnerId === p.learnerId &&
        r.signature === result.signature &&
        r.policyRevision === session.policyRevision,
    )
      ? PS.RELEASED
      : PS.READY;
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
  return session.state === S.CLOSED || session.state === S.ARCHIVED || session.state === S.CANCELLED
    ? PS.ABSENT
    : PS.NOT_STARTED;
}
export function sessionMaximum(model: InstructorModel, session: AssessmentSession) {
  return deliveryMaximum(model, session);
}
/** Statuses of a learner who has handed the paper in, whatever its grading stage. */
export const SUBMITTED_STATUSES: ReadonlySet<string> = new Set([
  PS.SUBMITTED,
  PS.PENDING,
  PS.READY,
  PS.RELEASED,
]);

/** How far a round has come: who handed in, what still needs the teacher, and the class average. */
export function sessionProgress(model: InstructorModel, session: AssessmentSession) {
  let submitted = 0,
    pending = 0,
    ready = 0,
    scored = 0,
    total = 0;
  for (const p of session.participants) {
    const status = participationStatus(model, session, p);
    if (!SUBMITTED_STATUSES.has(status)) continue;
    submitted += 1;
    if (status === PS.PENDING) pending += 1;
    if (status === PS.READY) ready += 1;
    const result = status === PS.PENDING ? null : participantResult(model, session, p);
    if (result) {
      scored += 1;
      total += result.score;
    }
  }
  return {
    participants: session.participants.length,
    submitted,
    pending,
    ready,
    average: scored ? total / scored : null,
    maximum: sessionMaximum(model, session),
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
  const release = session.releases.findLast(
    (r) =>
      r.learnerId === p.learnerId &&
      r.policyRevision === session.policyRevision &&
      (r.attemptId ? r.attemptId === current?.attempt.id : r.signature === current?.signature),
  );
  const result = release?.gradeRefs ? participantResult(model, session, p, release) : current;
  if (!result || !release || result.pending || p.invalidated || p.restricted || session.state === S.CANCELLED)
    return null;
  // Thresholds use the pinned released score, never a newer private grade.
  const flags = Object.fromEntries(
    SESSION_CHANNELS.map((channel) => {
      const rule = session.settings.disclosure[channel],
        closed = session.state === S.CLOSED || session.state === S.ARCHIVED;
      return [
        channel,
        rule !== D.NEVER &&
          (rule === D.FINAL ||
            (rule === D.CLOSED && closed) ||
            (rule === D.THRESHOLD && result.score >= session.settings.threshold)) &&
          !(
            session.settings.mode === SESSION_MODES.EXAM &&
            !closed &&
            (channel === "answers" || channel === "explanations")
          ),
      ];
    }),
  ) as Record<SessionChannel, boolean>;
  const available = (channel: SessionChannel) => flags[channel] && release.channels[channel];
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
    if (!session.settings.hideIncorrectAnswers) return true;
    const units = deliverySnapshot(model, session)?.pointUnits[a.revisionId];
    const maximum = units === undefined ? undefined : scorePoints(units);
    const points = pointsOf(a);
    return maximum !== undefined && points !== null && points >= maximum;
  };
  return {
    score: available("score") ? result.score : undefined,
    responses: available("responses")
      ? result.attempt.answers.map((a) => ({
          revisionId: a.revisionId,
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
        }))
      : undefined,
    answers: available("answers")
      ? result.attempt.answers.filter(canRevealAnswer).map((a) => {
          const payload = resolveQuestionRevision(model, a.revisionId)?.revision.payload;
          return {
            revisionId: a.revisionId,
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
      ? result.attempt.answers.map((a) => {
          const units = deliverySnapshot(model, session)?.pointUnits[a.revisionId];
          const feedback = gradeOf(a)?.feedback;
          return {
            revisionId: a.revisionId,
            prompt: resolveQuestionRevision(model, a.revisionId)?.revision.payload.prompt ?? "",
            maximum: units === undefined ? 0 : scorePoints(units),
            ...(available("answers") && canRevealAnswer(a) ? { points: pointsOf(a) ?? 0 } : {}),
            ...(feedback ? { feedback } : {}),
          };
        })
      : undefined,
    explanations: available("explanations")
      ? result.attempt.answers.filter(canRevealAnswer).map((a) => ({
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
  if (
    !deliverySnapshot(model, session) ||
    (session.source.kind !== SOURCE.WORKBOOK &&
      session.source.kind !== SOURCE.CLASSROOM &&
      !deliverySnapshot(model, session)?.questionRevisionIds.length) ||
    deliverySnapshot(model, session)?.questionRevisionIds.some((id) => {
      const q = resolveQuestionRevision(model, id);
      if (
        session.settings.mode === SESSION_MODES.EXAM &&
        (model.assessmentSessions.some(
          (s) =>
            s.source.kind === SOURCE.CLASSROOM &&
            s.source.questionRevisionId === id &&
            s.state !== S.CANCELLED,
        ) ||
          model.packShares.some(
            (share) =>
              !share.revoked &&
              model.studyPacks.some(
                (pack) =>
                  pack.id === share.packId &&
                  !pack.archived &&
                  pack.versions.some(
                    (version) =>
                      version.id === share.revisionId &&
                      packQuestionIds(model, pack, version.id, false).includes(id),
                  ),
              ),
          ))
      )
        return true;
      if (!q || (session.source.kind === SOURCE.COURSE && q.question.courseSlug !== session.courseSlug))
        return true;
      if (q.revision.payload.kind !== QUESTION_KINDS.ESSAY) return false;
      const snapshot = deliverySnapshot(model, session),
        rubricId = snapshot?.rubricIds[id];
      const rubric = model.gradingRubrics.find(
        (item) => item.id === rubricId && item.questionRevisionId === id,
      );
      const units = snapshot?.pointUnits[id];
      return (
        !rubric ||
        units === undefined ||
        sumScorePoints(rubric.criteria.map((item) => item.max)) !== scorePoints(units)
      );
    })
  )
    errors.push(CHECK.SOURCE);
  if (
    session.source.kind === SOURCE.CLASSROOM &&
    (settings.mode !== SESSION_MODES.PRACTICE ||
      !settings.opensAt ||
      !settings.closesAt ||
      Date.parse(settings.closesAt) - Date.parse(settings.opensAt) >
        CLASSROOM_LIMITS.MINUTES * CLASSROOM_LIMITS.MINUTE_MS ||
      eligibleSessionLearners(model, session, persona).length > CLASSROOM_LIMITS.PARTICIPANTS)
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
    settings.timezone !== SESSION_TIMEZONE ||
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
        settings.maxAttempts > L.ATTEMPTS))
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
    [settings.instructions, settings.notice].some(
      (doc) =>
        !(session.source.kind === SOURCE.COURSE
          ? validAuthoringDocument(doc, session.source.courseSlug)
          : isRichDocument(doc) && !richAssetIds(doc).length) ||
        richAssetIds(doc).some((id) => model.revokedAuthoringAssets.includes(id)),
    )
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
  model: InstructorModel,
  session: AssessmentSession,
  p: SessionParticipant,
) {
  if (
    session.source.kind === SOURCE.STANDALONE ||
    session.source.kind === SOURCE.WORKBOOK ||
    session.source.kind === SOURCE.CLASSROOM
  )
    return p.userId && p.cohortId
      ? { id: p.learnerId, learnerUserId: p.userId, name: p.name ?? p.alias, cohortId: p.cohortId, email: "" }
      : null;
  return (
    model.managedLearners.find(
      (l) => l.id === p.learnerId && l.courseSlug === session.courseSlug && l.versionId === session.versionId,
    ) ?? null
  );
}
