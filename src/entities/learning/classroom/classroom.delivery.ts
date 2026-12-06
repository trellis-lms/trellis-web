import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { AssessmentSession } from "@/entities/instructor/sessions/assessmentSession.types";
import { applySessionCommand } from "@/entities/instructor/sessions/assessmentSession.preview";
import {
  defaultSessionSettings,
  sessionModePreset,
} from "@/entities/instructor/sessions/assessmentSession.defaults";
import {
  SESSION_ACTIONS as A,
  SESSION_MODES,
  SESSION_STATES as S,
  SESSION_DISCLOSURES as D,
} from "@/entities/instructor/sessions/assessmentSession.constants";
import {
  participantResult,
  allowedDisclosures,
} from "@/entities/instructor/sessions/assessmentSession.selectors";
import { ATTEMPT_STATES } from "../assessment/assessmentRuntime.constants";
import { expiredAttempt } from "../assessment/assessmentRuntime.lifecycle";
import type { ClassroomActor, ClassroomData, ClassroomSource } from "./classroom.types";
export function createClassroomDelivery(
  model: InstructorModel,
  source: ClassroomSource,
  classId: string,
  title: string,
  closesAt: string,
  actor: ClassroomActor,
  classroom?: ClassroomData,
) {
  const created = applySessionCommand(
    model,
    {
      kind: A.CREATE,
      sessionId: "",
      expectedRevision: 0,
      confirmed: true,
      reason: "Classroom practice delivery",
      classId,
      source,
      settings: {
        ...defaultSessionSettings(title),
        ...sessionModePreset(SESSION_MODES.PRACTICE),
        maxAttempts: 1,
        opensAt: actor.now,
        closesAt,
        disclosure: source.parentSessionId
          ? { score: D.CLOSED, responses: D.CLOSED, answers: D.CLOSED, explanations: D.CLOSED }
          : { score: D.NEVER, responses: D.NEVER, answers: D.NEVER, explanations: D.NEVER },
      },
    },
    { ...actor, displayName: actor.name },
  );
  if (!created.ok) return null;
  const session = created.model.assessmentSessions.at(-1);
  if (!session) return null;
  const next = classroom
    ? {
        ...created.model,
        assessmentSessions: created.model.assessmentSessions.map((s) =>
          s === session ? { ...s, classroom } : s,
        ),
      }
    : created.model;
  const opened = applySessionCommand(
    next,
    {
      kind: A.OPEN,
      sessionId: session.id,
      expectedRevision: session.revision,
      confirmed: true,
      reason: "Open bounded classroom delivery",
    },
    { ...actor, displayName: actor.name },
  );
  return opened.ok ? { model: opened.model, sessionId: session.id } : null;
}
export function settleClassroomRound(
  model: InstructorModel,
  session: AssessmentSession,
  now: string,
): InstructorModel {
  const round = session.classroom?.rounds.find((r) => r.id === session.classroom?.activeRoundId),
    child = model.assessmentSessions.find((s) => s.id === round?.sessionId);
  if (!child) return model;
  const closed = { ...child, state: S.CLOSED, revision: child.revision + 1 };
  const next = {
    ...model,
    assessmentAttempts: model.assessmentAttempts.map((a) =>
      a.sessionId === child.id && a.state === ATTEMPT_STATES.ACTIVE ? expiredAttempt(a) : a,
    ),
    assessmentSessions: model.assessmentSessions.map((s) => (s === child ? closed : s)),
  };
  const releases = closed.participants.flatMap((p) => {
    const result = participantResult(next, closed, p);
    return result && !result.pending
      ? [
          {
            learnerId: p.learnerId,
            attemptId: result.attempt.id,
            gradeRefs: result.gradeRefs,
            signature: result.signature,
            policyRevision: closed.policyRevision,
            channels: allowedDisclosures(next, closed, p),
            at: now,
          },
        ]
      : [];
  });
  return {
    ...next,
    assessmentSessions: next.assessmentSessions.map((s) =>
      s.id === closed.id ? { ...closed, releases: [...closed.releases, ...releases] } : s,
    ),
  };
}
