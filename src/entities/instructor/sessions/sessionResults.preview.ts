import { ATTEMPT_STATES } from "@/entities/learning/assessment/assessmentRuntime.constants";
import {
  SESSION_ACTIONS as A,
  SESSION_ERRORS as E,
  SESSION_CHANNELS,
  SESSION_STATES as S,
} from "./assessmentSession.constants";
import { participantResult, allowedDisclosures, audienceLearners } from "./assessmentSession.selectors";
import { sessionActivity } from "./sessionActivity.preview";
import { INSTRUCTOR_NOW, INSTRUCTOR_ERRORS } from "../model/instructor.constants";
import type { AssessmentSession, SessionCommand } from "./assessmentSession.types";
import type { InstructorModel, InstructorActor, InstructorResult } from "../model/instructor.types";
export function applySessionResults(
  model: InstructorModel,
  session: AssessmentSession,
  command: SessionCommand,
  actor: InstructorActor,
): InstructorResult {
  if (command.kind !== A.RELEASE && command.kind !== A.INVALIDATE) return { ok: false, error: E.RESULT };
  if (session.state !== S.OPEN && session.state !== S.CLOSED && session.state !== S.ARCHIVED)
    return { ok: false, error: E.STATE };
  if (
    !command.learnerIds.length ||
    new Set(command.learnerIds).size !== command.learnerIds.length ||
    command.learnerIds.some((id) => !session.participants.some((p) => p.learnerId === id))
  )
    return { ok: false, error: E.SELECTION };
  const rows = session.participants.filter((p) => command.learnerIds.includes(p.learnerId));
  if (command.kind === A.INVALIDATE) {
    if (
      rows.some(
        (p) =>
          p.invalidated ||
          (!participantResult(model, session, p) &&
            !model.assessmentAttempts.some(
              (a) => a.id === p.attemptId && a.sessionId === session.id && a.learnerUserId === p.userId,
            )),
      )
    )
      return { ok: false, error: E.RESULT };
    return sessionActivity(
      {
        ...model,
        assessmentAttempts: model.assessmentAttempts.map((attempt) =>
          rows.some((p) => p.attemptId === attempt.id)
            ? { ...attempt, state: ATTEMPT_STATES.INVALIDATED, revision: (attempt.revision ?? 0) + 1 }
            : attempt,
        ),
      },
      {
        ...session,
        participants: session.participants.map((p) => (rows.includes(p) ? { ...p, invalidated: true } : p)),
      },
      command,
      actor,
    );
  }
  if (command.kind !== A.RELEASE) return { ok: false, error: E.SELECTION };
  const eligible = audienceLearners(model, session, session.settings, actor.persona);
  if (session.source.kind === "course" && rows.some((p) => !eligible.some((l) => l.id === p.learnerId)))
    return { ok: false, error: E.ELIGIBILITY };
  if (rows.some((p) => participantResult(model, session, p)?.signature !== command.signatures[p.learnerId]))
    return { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
  if (
    rows.some((p) => {
      const result = participantResult(model, session, p),
        channels = allowedDisclosures(model, session, p);
      return !result || result.pending || !SESSION_CHANNELS.some((c) => channels[c]);
    })
  )
    return { ok: false, error: E.RESULT };
  const releases = rows.flatMap((p) => {
    const result = participantResult(model, session, p);
    return result
      ? [
          {
            learnerId: p.learnerId,
            signature: result.signature,
            attemptId: result.attempt.id,
            gradeRefs: result.gradeRefs,
            policyRevision: session.policyRevision,
            channels: allowedDisclosures(model, session, p),
            at: actor.now ?? INSTRUCTOR_NOW,
          },
        ]
      : [];
  });
  return sessionActivity(model, { ...session, releases: [...session.releases, ...releases] }, command, actor);
}
