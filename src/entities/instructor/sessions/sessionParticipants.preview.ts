import { SESSION_ACTIONS as A, SESSION_ERRORS as E } from "./assessmentSession.constants";
import { audienceLearners } from "./assessmentSession.selectors";
import { sessionActivity } from "./sessionActivity.preview";
import { SESSION_LIMITS } from "./assessmentSession.constants";
import type { AssessmentSession, SessionCommand } from "./assessmentSession.types";
import type { InstructorActor, InstructorModel, InstructorResult } from "../model/instructor.types";
import { INSTRUCTOR_NOW } from "../model/instructor.constants";
export function applySessionParticipants(
  model: InstructorModel,
  session: AssessmentSession,
  command: SessionCommand,
  actor: InstructorActor,
): InstructorResult {
  if (command.kind === A.ALIAS) {
    const p = session.participants.find((p) => p.learnerId === command.learnerId),
      alias = command.alias.trim();
    if (
      !p ||
      !alias ||
      alias.length > SESSION_LIMITS.ALIAS ||
      session.participants.some(
        (p) => p.learnerId !== command.learnerId && p.alias.toLocaleLowerCase() === alias.toLocaleLowerCase(),
      )
    )
      return { ok: false, error: E.SELECTION };
    return sessionActivity(
      model,
      {
        ...session,
        participants: session.participants.map((row) =>
          row === p
            ? {
                ...row,
                alias,
                aliasHistory: [
                  ...row.aliasHistory,
                  {
                    before: row.alias,
                    after: alias,
                    reason: command.reason,
                    at: actor.now ?? INSTRUCTOR_NOW,
                  },
                ],
              }
            : row,
        ),
      },
      command,
      actor,
    );
  }
  if (command.kind !== A.RESTRICT && command.kind !== A.RESTORE) return { ok: false, error: E.SELECTION };
  if (
    !command.learnerIds.length ||
    new Set(command.learnerIds).size !== command.learnerIds.length ||
    command.learnerIds.some(
      (id) =>
        !session.participants.some(
          (p) => p.learnerId === id && p.restricted === (command.kind === A.RESTORE),
        ),
    )
  )
    return { ok: false, error: E.SELECTION };
  const eligible = audienceLearners(model, session, session.settings, actor.persona);
  if (command.learnerIds.some((id) => !eligible.some((l) => l.id === id)))
    return { ok: false, error: E.ELIGIBILITY };
  return sessionActivity(
    model,
    {
      ...session,
      participants: session.participants.map((p) =>
        command.learnerIds.includes(p.learnerId) ? { ...p, restricted: command.kind === A.RESTRICT } : p,
      ),
    },
    command,
    actor,
  );
}
