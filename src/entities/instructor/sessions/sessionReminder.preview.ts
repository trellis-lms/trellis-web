import { INBOX_LIMITS } from "../inbox/inbox.constants";
import { INSTRUCTOR_ERRORS as E } from "../model/instructor.constants";
import {
  PARTICIPATION,
  SESSION_ERRORS,
  SESSION_PARTICIPANT_VIA,
  SESSION_STATES,
} from "./assessmentSession.constants";
import { participationStatus } from "./assessmentSession.selectors";
import type { InstructorModel, InstructorResult } from "../model/instructor.types";
import type { AssessmentSession, SessionParticipant } from "./assessmentSession.types";

const UNFINISHED: ReadonlySet<string> = new Set([PARTICIPATION.NOT_STARTED, PARTICIPATION.IN_PROGRESS]);

/** Students of an open round who still owe a paper. A guest has no account, so no bell to ring. */
export function studentsToRemind(
  model: InstructorModel,
  session: AssessmentSession,
  nowIso: string,
): (SessionParticipant & { userId: string })[] {
  const { opensAt, closesAt } = session.settings;
  const now = Date.parse(nowIso);
  if (
    session.state !== SESSION_STATES.OPEN ||
    (opensAt && now < Date.parse(opensAt)) ||
    (closesAt && now >= Date.parse(closesAt))
  )
    return [];
  return session.participants.filter(
    (item): item is SessionParticipant & { userId: string } =>
      item.userId !== undefined &&
      item.via !== SESSION_PARTICIPANT_VIA.GUEST &&
      UNFINISHED.has(participationStatus(model, session, item)),
  );
}

/** Changes nobody's paper, so the round keeps its revision and needs no reason. */
export function remindSession(
  model: InstructorModel,
  session: AssessmentSession,
  command: { studentIds: string[]; text: string },
  now: string,
): InstructorResult {
  const text = command.text.trim();
  if (!text || text.length > INBOX_LIMITS.REMINDER || !command.studentIds.length)
    return { ok: false, error: E.REQUIRED };
  const reachable = new Set(studentsToRemind(model, session, now).map((item) => item.userId));
  if (!command.studentIds.every((id) => reachable.has(id)))
    return { ok: false, error: SESSION_ERRORS.SELECTION };
  const reminder = { studentIds: [...new Set(command.studentIds)], text, at: now };
  return {
    ok: true,
    model: {
      ...model,
      assessmentSessions: model.assessmentSessions.map((item) =>
        item.id === session.id ? { ...item, reminders: [...(item.reminders ?? []), reminder] } : item,
      ),
    },
  };
}
