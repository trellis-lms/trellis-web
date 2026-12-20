import { SESSION_PARTICIPANT_VIA } from "@/entities/instructor/sessions/assessmentSession.constants";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { RUNTIME_ERRORS } from "./assessmentRuntime.constants";
import type { RuntimeActor, RuntimeError } from "./assessmentRuntime.types";
import { EXAM_LINK_AVAILABILITY, EXAM_LINK_LEARNER_PREFIX, EXAM_LINK_LIMITS } from "./examLink.constants";
import { examLinkView, isRoundOwner, sessionByLinkCode } from "./examLink.selectors";
import type { ExamLinkTaker } from "./examLink.types";

export type ExamLinkJoinResult =
  { ok: true; model: InstructorModel; sessionId: string } | { ok: false; error: RuntimeError };

/** The runtime actor of a taker; `memberId` lets a class member land on their own seat. */
export function examLinkActor(taker: ExamLinkTaker, now: string, memberId?: string): RuntimeActor {
  return { userId: taker.userId, name: taker.name, now, available: true, ...(memberId ? { memberId } : {}) };
}
/**
 * Seats the taker on the round the link opens. Someone already on the roster (a class member, or
 * a returning taker) keeps their seat. The seat carries the class id so grading and results treat
 * the hand-in like a class one; only `via` tells the teacher it came through the link.
 */
export function joinRoundByLink(
  model: InstructorModel,
  command: { code: string; taker: ExamLinkTaker; memberId?: string },
  now: string,
): ExamLinkJoinResult {
  const session = sessionByLinkCode(model, command.code),
    view = examLinkView(model, command.code, now);
  if (
    !session ||
    !view ||
    isRoundOwner(model, command.code, command.taker.userId) ||
    (command.memberId !== undefined && isRoundOwner(model, command.code, command.memberId))
  )
    return { ok: false, error: RUNTIME_ERRORS.ACCESS };
  const { taker } = command,
    name = taker.name.trim(),
    email = (taker.email ?? "").trim();
  const seated = session.participants.some(
    (p) => p.userId === taker.userId || (command.memberId !== undefined && p.userId === command.memberId),
  );
  if (seated) return { ok: true, model, sessionId: session.id };
  if (view.availability !== EXAM_LINK_AVAILABILITY.OPEN) return { ok: false, error: RUNTIME_ERRORS.STATE };
  if (!name || name.length > EXAM_LINK_LIMITS.NAME || email.length > EXAM_LINK_LIMITS.EMAIL)
    return { ok: false, error: RUNTIME_ERRORS.ANSWERS };
  return {
    ok: true,
    sessionId: session.id,
    model: {
      ...model,
      assessmentSessions: model.assessmentSessions.map((s) =>
        s.id === session.id
          ? {
              ...s,
              participants: [
                ...s.participants,
                {
                  learnerId: `${EXAM_LINK_LEARNER_PREFIX}${taker.userId}`,
                  userId: taker.userId,
                  name,
                  cohortId: s.classId ?? "",
                  via: taker.guest ? SESSION_PARTICIPANT_VIA.GUEST : SESSION_PARTICIPANT_VIA.LINK,
                  ...(email ? { email } : {}),
                  attemptIds: [],
                  restricted: false,
                  invalidated: false,
                  started: false,
                  attemptId: null,
                  alias: "",
                  aliasHistory: [],
                },
              ],
            }
          : s,
      ),
    },
  };
}
