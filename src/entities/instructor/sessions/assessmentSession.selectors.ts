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
  session: Pick<AssessmentSession, "courseSlug" | "versionId" | "assessmentId">,
) {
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
): boolean {
  const source = sessionSource(model, session);
  return Boolean(
    source &&
    instructorCanReadCourse(persona, source.course) &&
    (persona === P.INSTRUCTOR || persona === P.READER),
  );
}
export function canManageSession(persona: InstructorPersona): boolean {
  return persona === P.INSTRUCTOR;
}
export function eligibleSessionLearners(
  model: InstructorModel,
  session: Pick<AssessmentSession, "courseSlug" | "versionId">,
  persona: InstructorPersona,
) {
  return model.managedLearners.filter(
    (l) =>
      l.courseSlug === session.courseSlug &&
      l.versionId === session.versionId &&
      l.state === LEARNER_STATES.ACTIVE &&
      model.teachingCohorts.some(
        (c) =>
          c.id === l.cohortId &&
          c.members.some((m) => m.id === l.studentId) &&
          canReadTeachingCohort(persona, c),
      ),
  );
}
export function audienceLearners(
  model: InstructorModel,
  session: Pick<AssessmentSession, "courseSlug" | "versionId">,
  settings: SessionSettings,
  persona: InstructorPersona,
) {
  return eligibleSessionLearners(model, session, persona).filter(
    (l) =>
      settings.audience === A.ALL ||
      settings.audienceIds.includes(settings.audience === A.COHORTS ? l.cohortId : l.id),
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
  const learner = model.managedLearners.find(
    (l) => l.id === p.learnerId && l.courseSlug === session.courseSlug && l.versionId === session.versionId,
  );
  const source = sessionSource(model, session);
  const attempt = model.assessmentAttempts.find(
    (a) =>
      a.id === p.attemptId &&
      a.studentId === learner?.studentId &&
      a.cohortId === learner.cohortId &&
      a.courseSlug === session.courseSlug &&
      a.versionId === session.versionId &&
      a.assessmentId === session.assessmentId,
  );
  if (
    !source ||
    !attempt ||
    attempt.answers.length !== source.assessment.questionRevisionIds.length ||
    new Set(attempt.answers.map((a) => a.revisionId)).size !== attempt.answers.length
  )
    return null;
  return attempt.answers.every(
    (a) =>
      source.assessment.questionRevisionIds.includes(a.revisionId) &&
      (!a.manualSubmissionId ||
        model.gradingSubmissions.some(
          (sub) =>
            sub.id === a.manualSubmissionId &&
            sub.studentId === attempt.studentId &&
            sub.cohortId === attempt.cohortId &&
            sub.courseSlug === session.courseSlug &&
            sub.courseVersionId === session.versionId &&
            sub.assessmentId === session.assessmentId &&
            sub.questionRevisionId === a.revisionId,
        )),
  )
    ? attempt
    : null;
}
export function participantResult(model: InstructorModel, session: AssessmentSession, p: SessionParticipant) {
  const attempt = participantAttempt(model, session, p);
  if (!attempt) return null;
  const values = attempt.answers.map((a) =>
    a.manualSubmissionId
      ? model.gradingSubmissions.find((s) => s.id === a.manualSubmissionId)?.grades.at(-1)
      : a.points,
  );
  const pending = values.some((v) => v === null || v === undefined);
  const score = values.reduce<number>((n, v) => n + (typeof v === "number" ? v : v ? gradeTotal(v) : 0), 0);
  const signature = JSON.stringify([attempt.id, attempt.answers, values]);
  return { attempt, pending, score, signature };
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
  if (p.attemptId) return PS.SUBMITTED;
  if (p.started) return PS.IN_PROGRESS;
  return session.state === S.CLOSED || session.state === S.ARCHIVED || session.state === S.CANCELLED
    ? PS.ABSENT
    : PS.NOT_STARTED;
}
export function sessionMaximum(model: InstructorModel, session: AssessmentSession) {
  return (
    sessionSource(model, session)?.assessment.questionRevisionIds.reduce(
      (n, id) => n + (resolveQuestionRevision(model, id)?.revision.payload.points ?? 0),
      0,
    ) ?? 0
  );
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
) {
  if (!canReadSession(model, persona, session) || !canManageSession(persona)) return null;
  const result = participantResult(model, session, p),
    flags = allowedDisclosures(model, session, p);
  const release = session.releases.findLast(
    (r) =>
      r.learnerId === p.learnerId &&
      r.signature === result?.signature &&
      r.policyRevision === session.policyRevision,
  );
  if (!result || !release) return null;
  const available = (channel: SessionChannel) => flags[channel] && release.channels[channel];
  const canRevealAnswer = (a: (typeof result.attempt.answers)[number]) => {
    if (!session.settings.hideIncorrectAnswers) return true;
    const maximum = resolveQuestionRevision(model, a.revisionId)?.revision.payload.points;
    const grade = a.manualSubmissionId
      ? model.gradingSubmissions.find((s) => s.id === a.manualSubmissionId)?.grades.at(-1)
      : undefined;
    const points = a.manualSubmissionId ? (grade ? gradeTotal(grade) : null) : a.points;
    return maximum !== undefined && points !== null && points >= maximum;
  };
  return {
    score: available("score") ? result.score : undefined,
    responses: available("responses")
      ? result.attempt.answers.map((a) => ({
          revisionId: a.revisionId,
          text: a.text,
          options: a.selectedOptionIds,
        }))
      : undefined,
    answers: available("answers")
      ? result.attempt.answers.filter(canRevealAnswer).map((a) => {
          const payload = resolveQuestionRevision(model, a.revisionId)?.revision.payload;
          return {
            revisionId: a.revisionId,
            options: payload?.correctOptionIds ?? (payload?.correctOptionId ? [payload.correctOptionId] : []),
            accepted: payload?.acceptedAnswers ?? [],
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
  const source = sessionSource(model, session),
    settings = session.settings,
    errors: (typeof CHECK)[keyof typeof CHECK][] = [];
  if (
    !source ||
    !source.assessment.questionRevisionIds.length ||
    source.assessment.questionRevisionIds.some((id) => {
      const q = resolveQuestionRevision(model, id);
      return !q || q.question.courseSlug !== session.courseSlug;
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
    !audienceLearners(model, session, settings, persona).length ||
    new Set(settings.audienceIds).size !== settings.audienceIds.length ||
    (settings.audience !== A.ALL &&
      settings.audienceIds.some(
        (id) =>
          !eligibleSessionLearners(model, session, persona).some(
            (l) => (settings.audience === A.COHORTS ? l.cohortId : l.id) === id,
          ),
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
  if (
    [settings.instructions, settings.notice].some(
      (doc) =>
        !validAuthoringDocument(doc, session.courseSlug) ||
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
) {
  return (
    participantAttempt(model, session, p)?.answers.flatMap((a) =>
      model.gradingSubmissions.filter(
        (s) => s.id === a.manualSubmissionId && canReadSubmission(model, persona, s),
      ),
    ) ?? []
  );
}
