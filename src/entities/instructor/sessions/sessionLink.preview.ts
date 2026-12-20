import { nextInviteCode } from "../groups/inviteCode.utils";
import { SESSION_ACTIONS as A, SESSION_ERRORS as E } from "./assessmentSession.constants";
import type { AssessmentSession, SessionCommand } from "./assessmentSession.types";
import type { InstructorModel, InstructorResult } from "../model/instructor.types";

const SEED_SPREAD = 2654435761;
/** Every code in use, so a new one never repeats; a replaced code is kept out of reach too. */
export function takenLinkCodes(model: InstructorModel): Set<string> {
  return new Set(model.assessmentSessions.map((s) => s.link.code).filter(Boolean));
}
export function newLinkCode(model: InstructorModel, retired: readonly string[] = []): string {
  const taken = takenLinkCodes(model);
  for (const code of retired) taken.add(code);
  // The golden-ratio multiplier spreads consecutive seeds, so neighbouring rounds do not get look-alike codes.
  return nextInviteCode(Math.imul(taken.size + 1, SEED_SPREAD) >>> 0, taken);
}
/**
 * Turns the round's public link on or off, or replaces its code. The revision stays: the link
 * decides who may come in and changes nobody's paper.
 */
export function applySessionLink(
  model: InstructorModel,
  session: AssessmentSession,
  command: SessionCommand,
): InstructorResult {
  const link =
    command.kind === A.LINK_ON
      ? { ...session.link, enabled: true }
      : command.kind === A.LINK_OFF
        ? { ...session.link, enabled: false }
        : command.kind === A.LINK_REPLACE
          ? { ...session.link, code: newLinkCode(model, [session.link.code]) }
          : null;
  if (!link) return { ok: false, error: E.STATE };
  return {
    ok: true,
    model: {
      ...model,
      assessmentSessions: model.assessmentSessions.map((s) => (s.id === session.id ? { ...s, link } : s)),
    },
  };
}
