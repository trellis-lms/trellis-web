import { expireDueSessionAttempts } from "@/entities/learning/assessment/assessmentRuntime.lifecycle";
import { ATTEMPT_STATES } from "@/entities/learning/assessment/assessmentRuntime.constants";
import { sessionSourceFields } from "./assessmentSession.source";
import { SESSION_LINK_ACTIONS, SESSION_OPERATOR } from "./assessmentSession.constants";
import { applySessionLink, newLinkCode } from "./sessionLink.preview";
import { applySessionResults } from "./sessionResults.preview";
import { sessionActivity } from "./sessionActivity.preview";
import { applySessionParticipants } from "./sessionParticipants.preview";
import { withActivity } from "../learners/learnerManagement.preview";
import {
  INSTRUCTOR_ERRORS as E,
  INSTRUCTOR_NOW,
  INSTRUCTOR_OUTCOMES as O,
} from "../model/instructor.constants";
import {
  SESSION_ACTIONS as A,
  SESSION_STATES as S,
  SESSION_ERRORS as SE,
  SESSION_CHANNELS,
} from "./assessmentSession.constants";
import {
  canReadSession,
  canManageSession,
  sessionPreflight,
  audienceLearners,
  sessionHasAttempts,
  participantResult,
  allowedDisclosures,
} from "./assessmentSession.selectors";
import type { InstructorActor, InstructorModel, InstructorResult } from "../model/instructor.types";
import type { AssessmentSession, SessionCommand, SessionSettings } from "./assessmentSession.types";
export function applySessionCommand(
  model: InstructorModel,
  command: SessionCommand,
  actor: InstructorActor,
): InstructorResult {
  if (!canManageSession(actor.persona)) return { ok: false, error: E.FORBIDDEN };
  // A reason explains a change to a live round. Creating a round, or opening one that is still draft
  // or scheduled, changes nobody's work, so it needs none.
  const needsReason = !(
    command.kind === A.CREATE ||
    command.kind === A.OPEN ||
    command.kind === A.SCHEDULE ||
    SESSION_LINK_ACTIONS.has(command.kind)
  );
  if (!command.confirmed || (needsReason && !command.reason.trim())) return { ok: false, error: E.REQUIRED };
  if (actor.outcome !== O.SUCCESS)
    return { ok: false, error: actor.outcome === O.CONFLICT ? E.CONFLICT : E.FAILURE };
  if (command.kind === A.CREATE) {
    const session: AssessmentSession = {
      id: `session-${model.sessionSequence}`,
      ...sessionSourceFields(command.source),
      classId: command.classId,
      assessmentId: command.source.assessmentId,
      revision: 1,
      policyRevision: 1,
      state: S.DRAFT,
      settings: structuredClone(command.settings),
      participants: [],
      releases: [],
      link: { code: newLinkCode(model), enabled: false },
    };
    if (!canReadSession(model, actor.persona, session, actor.userId))
      return { ok: false, error: E.NOT_FOUND };
    if (command.expectedRevision !== 0 || sessionPreflight(model, session, actor.persona).length)
      return { ok: false, error: SE.PREFLIGHT };
    session.participants = audienceLearners(model, session, session.settings, actor.persona).map((l) => ({
      learnerId: l.id,
      userId: l.learnerUserId,
      name: l.name,
      cohortId: l.cohortId,
      attemptIds: [],
      restricted: false,
      invalidated: false,
      started: false,
      attemptId: null,
      alias: "",
      aliasHistory: [],
    }));
    const created: InstructorResult = {
      ok: true,
      model: withActivity(
        {
          ...model,
          sessionSequence: model.sessionSequence + 1,
          assessmentSessions: [...model.assessmentSessions, session],
        },
        {
          action: A.CREATE,
          actor: actor.displayName ?? SESSION_OPERATOR,
          at: actor.now,
          resourceId: session.id,
          target: session.settings.name,
          reason: command.reason.trim(),
          outcome: "success",
        },
      ),
    };
    if (!command.open) return created;
    const opensLater =
      Boolean(session.settings.opensAt) &&
      Date.parse(session.settings.opensAt) > Date.parse(actor.now ?? INSTRUCTOR_NOW);
    return applySessionCommand(
      created.model,
      {
        kind: opensLater ? A.SCHEDULE : A.OPEN,
        sessionId: session.id,
        expectedRevision: session.revision,
        reason: "",
        confirmed: true,
      },
      actor,
    );
  }
  const session = model.assessmentSessions.find(
    (s) => s.id === command.sessionId && canReadSession(model, actor.persona, s, actor.userId),
  );
  if (!session) return { ok: false, error: E.NOT_FOUND };
  if (session.revision !== command.expectedRevision) return { ok: false, error: E.CONFLICT };
  if (SESSION_LINK_ACTIONS.has(command.kind)) return applySessionLink(model, session, command);
  if (
    session.state === S.CANCELLED ||
    (session.state === S.ARCHIVED && command.kind !== A.RELEASE && command.kind !== A.INVALIDATE)
  )
    return { ok: false, error: SE.STATE };
  if (command.kind === A.SAVE) {
    const next = {
      ...session,
      settings: structuredClone(command.settings),
      policyRevision:
        JSON.stringify([
          session.settings.mode,
          session.settings.disclosure,
          session.settings.threshold,
          session.settings.hideIncorrectAnswers,
        ]) ===
        JSON.stringify([
          command.settings.mode,
          command.settings.disclosure,
          command.settings.threshold,
          command.settings.hideIncorrectAnswers,
        ])
          ? session.policyRevision
          : session.policyRevision + 1,
    };
    if (
      session.publishedAt &&
      JSON.stringify([session.settings.audience, [...session.settings.audienceIds].sort()]) !==
        JSON.stringify([next.settings.audience, [...next.settings.audienceIds].sort()])
    )
      return { ok: false, error: SE.LOCKED };
    if (sessionPreflight(model, next, actor.persona).length) return { ok: false, error: SE.PREFLIGHT };
    const affecting = (s: SessionSettings) =>
      JSON.stringify([
        s.mode,
        s.opensAt,
        s.closesAt,
        s.durationMinutes,
        s.maxAttempts,
        s.dueAt,
        s.lateSubmission,
        s.assistance,
        s.audience,
        [...s.audienceIds].sort(),
      ]);
    if (sessionHasAttempts(session) && affecting(session.settings) !== affecting(command.settings))
      return { ok: false, error: SE.LOCKED };
    if (!sessionHasAttempts(session) && session.state === S.DRAFT)
      next.participants = audienceLearners(model, next, next.settings, actor.persona).map(
        (l) =>
          session.participants.find((p) => p.learnerId === l.id) ?? {
            learnerId: l.id,
            userId: l.learnerUserId,
            name: l.name,
            cohortId: l.cohortId,
            attemptIds: [],
            restricted: false,
            invalidated: false,
            started: false,
            attemptId: null,
            alias: "",
            aliasHistory: [],
          },
      );
    return sessionActivity(model, next, command, actor);
  }
  if (command.kind === A.SCHEDULE || command.kind === A.OPEN) {
    if (!(session.state === S.DRAFT || (command.kind === A.OPEN && session.state === S.SCHEDULED)))
      return { ok: false, error: SE.STATE };
    if (
      sessionPreflight(model, session, actor.persona).length ||
      (command.kind === A.SCHEDULE && !session.settings.opensAt)
    )
      return { ok: false, error: SE.PREFLIGHT };
    return sessionActivity(
      model,
      {
        ...session,
        state: command.kind === A.OPEN ? S.OPEN : S.SCHEDULED,
        publishedAt: session.publishedAt ?? actor.now,
        membershipRevision: model.teachingCohorts.find((c) => c.id === session.classId)?.revision,
        participants: session.publishedAt
          ? session.participants
          : audienceLearners(model, session, session.settings, actor.persona).map((l) => ({
              learnerId: l.id,
              userId: l.learnerUserId,
              name: l.name,
              cohortId: l.cohortId,
              restricted: false,
              invalidated: false,
              started: false,
              attemptId: null,
              attemptIds: [],
              alias: "",
              aliasHistory: [],
            })),
      },
      command,
      actor,
    );
  }
  if (command.kind === A.CLOSE || command.kind === A.CANCEL || command.kind === A.ARCHIVE) {
    const settled = expireDueSessionAttempts(model, session, actor.now);
    if (
      session.participants.some(
        (p) =>
          (p.started && !p.attemptId) ||
          settled.assessmentAttempts.some(
            (attempt) => attempt.id === p.attemptId && attempt.state === ATTEMPT_STATES.ACTIVE,
          ),
      )
    )
      return { ok: false, error: SE.STATE };
    if (
      command.kind === A.ARCHIVE &&
      session.participants.some((p) => {
        if (
          !p.attemptId ||
          p.invalidated ||
          settled.assessmentAttempts.find((attempt) => attempt.id === p.attemptId)?.state ===
            ATTEMPT_STATES.EXPIRED
        )
          return false;
        const result = participantResult(model, session, p);
        if (!result || result.pending) return true;
        const allowed = allowedDisclosures(model, session, p);
        return SESSION_CHANNELS.some(
          (channel) =>
            allowed[channel] &&
            !session.releases.some(
              (r) =>
                r.learnerId === p.learnerId &&
                r.signature === result.signature &&
                r.policyRevision === session.policyRevision &&
                r.channels[channel],
            ),
        );
      })
    )
      return { ok: false, error: SE.UNFINISHED };
    const allowed =
      command.kind === A.CLOSE
        ? session.state === S.OPEN
        : command.kind === A.ARCHIVE
          ? session.state === S.CLOSED
          : session.state === S.DRAFT || session.state === S.SCHEDULED || session.state === S.OPEN;
    if (!allowed) return { ok: false, error: SE.STATE };
    return sessionActivity(
      settled,
      {
        ...session,
        state: command.kind === A.CLOSE ? S.CLOSED : command.kind === A.ARCHIVE ? S.ARCHIVED : S.CANCELLED,
      },
      command,
      actor,
    );
  }
  if (command.kind === A.RESTRICT || command.kind === A.RESTORE || command.kind === A.ALIAS)
    return applySessionParticipants(model, session, command, actor);
  if (command.kind === A.RELEASE || command.kind === A.INVALIDATE)
    return applySessionResults(model, session, command, actor);
  return { ok: false, error: E.FORBIDDEN };
}
