import { SESSION_DEFAULTS as DEFAULTS } from "./assessmentSession.constants";
import { sessionActivity } from "./sessionActivity.preview";
import { richTextFromPlain } from "@/ui/editor/richText.document";
import { withActivity } from "./learnerManagement.preview";
import { INSTRUCTOR_ERRORS as E, INSTRUCTOR_OUTCOMES as O } from "./instructor.constants";
import {
  SESSION_ACTIONS as A,
  SESSION_STATES as S,
  SESSION_MODES as M,
  SESSION_AUDIENCES as AU,
  SESSION_DISCLOSURES as D,
  SESSION_ERRORS as SE,
  SESSION_TIMEZONE,
} from "./assessmentSession.constants";
import {
  canReadSession,
  canManageSession,
  sessionPreflight,
  audienceLearners,
  sessionHasAttempts,
} from "./assessmentSession.selectors";
import type { InstructorActor, InstructorModel, InstructorResult } from "./instructor.types";
import type { AssessmentSession, SessionCommand, SessionSettings } from "./assessmentSession.types";
export function sessionModePreset(
  mode: SessionSettings["mode"],
): Pick<SessionSettings, "mode" | "durationMinutes" | "maxAttempts" | "disclosure"> {
  const practice = mode === M.PRACTICE;
  return {
    mode,
    durationMinutes: practice ? null : DEFAULTS.DURATION,
    maxAttempts: practice ? null : DEFAULTS.ATTEMPTS,
    disclosure: {
      score: D.FINAL,
      responses: practice ? D.FINAL : D.CLOSED,
      answers: practice ? D.FINAL : D.CLOSED,
      explanations: practice ? D.FINAL : D.CLOSED,
    },
  };
}
export function defaultSessionSettings(name: string): SessionSettings {
  return {
    name,
    mode: M.EXAM,
    purpose: "",
    instructions: richTextFromPlain(""),
    notice: richTextFromPlain(""),
    paperHeader: "",
    opensAt: "",
    closesAt: "",
    timezone: SESSION_TIMEZONE,
    durationMinutes: DEFAULTS.DURATION,
    maxAttempts: DEFAULTS.ATTEMPTS,
    audience: AU.ALL,
    audienceIds: [],
    disclosure: { score: D.FINAL, responses: D.CLOSED, answers: D.CLOSED, explanations: D.CLOSED },
    threshold: DEFAULTS.THRESHOLD,
  };
}
export function applySessionCommand(
  model: InstructorModel,
  command: SessionCommand,
  actor: InstructorActor,
): InstructorResult {
  if (!canManageSession(actor.persona)) return { ok: false, error: E.FORBIDDEN };
  if (!command.confirmed || !command.reason.trim()) return { ok: false, error: E.REQUIRED };
  if (actor.outcome !== O.SUCCESS)
    return { ok: false, error: actor.outcome === O.CONFLICT ? E.CONFLICT : E.FAILURE };
  if (command.kind === A.CREATE) {
    const session: AssessmentSession = {
      id: `session-${model.sessionSequence}`,
      courseSlug: command.courseSlug,
      versionId: command.versionId,
      assessmentId: command.assessmentId,
      revision: 1,
      policyRevision: 1,
      state: S.DRAFT,
      settings: structuredClone(command.settings),
      participants: [],
      releases: [],
      receipts: [],
    };
    if (!canReadSession(model, actor.persona, session)) return { ok: false, error: E.NOT_FOUND };
    if (command.expectedRevision !== 0 || sessionPreflight(model, session, actor.persona).length)
      return { ok: false, error: SE.PREFLIGHT };
    session.participants = audienceLearners(model, session, session.settings, actor.persona).map((l) => ({
      learnerId: l.id,
      restricted: false,
      invalidated: false,
      started: false,
      attemptId: null,
      alias: "",
      aliasHistory: [],
    }));
    return {
      ok: true,
      model: withActivity(
        {
          ...model,
          sessionSequence: model.sessionSequence + 1,
          assessmentSessions: [...model.assessmentSessions, session],
        },
        {
          courseSlug: session.courseSlug,
          action: A.CREATE,
          actor: actor.persona,
          target: session.id,
          reason: command.reason.trim(),
          outcome: "success",
        },
      ),
    };
  }
  const session = model.assessmentSessions.find(
    (s) => s.id === command.sessionId && canReadSession(model, actor.persona, s),
  );
  if (!session) return { ok: false, error: E.NOT_FOUND };
  if (session.revision !== command.expectedRevision) return { ok: false, error: E.CONFLICT };
  if (session.state === S.ARCHIVED || session.state === S.CANCELLED) return { ok: false, error: SE.STATE };
  if (command.kind === A.SAVE) {
    const next = {
      ...session,
      settings: structuredClone(command.settings),
      policyRevision: session.policyRevision + 1,
    };
    if (sessionPreflight(model, next, actor.persona).length) return { ok: false, error: SE.PREFLIGHT };
    const affecting = (s: SessionSettings) =>
      JSON.stringify([
        s.mode,
        s.opensAt,
        s.closesAt,
        s.durationMinutes,
        s.maxAttempts,
        s.audience,
        [...s.audienceIds].sort(),
      ]);
    if (sessionHasAttempts(session) && affecting(session.settings) !== affecting(command.settings))
      return { ok: false, error: SE.LOCKED };
    if (!sessionHasAttempts(session))
      next.participants = audienceLearners(model, next, next.settings, actor.persona).map(
        (l) =>
          session.participants.find((p) => p.learnerId === l.id) ?? {
            learnerId: l.id,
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
      { ...session, state: command.kind === A.OPEN ? S.OPEN : S.SCHEDULED },
      command,
      actor,
    );
  }
  if (command.kind === A.CLOSE || command.kind === A.CANCEL || command.kind === A.ARCHIVE) {
    if (session.participants.some((p) => p.started && !p.attemptId)) return { ok: false, error: SE.STATE };
    const allowed =
      command.kind === A.CLOSE
        ? session.state === S.OPEN
        : command.kind === A.ARCHIVE
          ? session.state === S.CLOSED
          : session.state === S.DRAFT || session.state === S.SCHEDULED || session.state === S.OPEN;
    if (!allowed) return { ok: false, error: SE.STATE };
    return sessionActivity(
      model,
      {
        ...session,
        state: command.kind === A.CLOSE ? S.CLOSED : command.kind === A.ARCHIVE ? S.ARCHIVED : S.CANCELLED,
      },
      command,
      actor,
    );
  }
  return { ok: false, error: E.FORBIDDEN };
}
