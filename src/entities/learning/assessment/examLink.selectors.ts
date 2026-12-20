import { SESSION_STATES } from "@/entities/instructor/sessions/assessmentSession.constants";
import { normalizeInviteCode } from "@/entities/instructor/groups/inviteCode.utils";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { AssessmentSession } from "@/entities/instructor/sessions/assessmentSession.types";
import { deliveryMaximum, deliverySnapshot } from "./assessmentDelivery.selectors";
import { EXAM_LINK_AVAILABILITY as AVAILABILITY } from "./examLink.constants";
import type { ExamLinkAvailability } from "./examLink.types";

/** A link that is off, replaced or never issued finds nothing: the page cannot tell them apart. */
export function sessionByLinkCode(model: InstructorModel, rawCode: string): AssessmentSession | undefined {
  const code = normalizeInviteCode(rawCode);
  return code ? model.assessmentSessions.find((s) => s.link.enabled && s.link.code === code) : undefined;
}
function availabilityOf(session: AssessmentSession, now: number): ExamLinkAvailability {
  const { opensAt, closesAt } = session.settings;
  if (session.state === SESSION_STATES.DRAFT) return AVAILABILITY.NOT_YET;
  if (
    session.state === SESSION_STATES.CLOSED ||
    session.state === SESSION_STATES.ARCHIVED ||
    session.state === SESSION_STATES.CANCELLED
  )
    return AVAILABILITY.CLOSED;
  if (opensAt && now < Date.parse(opensAt)) return AVAILABILITY.NOT_YET;
  if (closesAt && now >= Date.parse(closesAt)) return AVAILABILITY.CLOSED;
  return AVAILABILITY.OPEN;
}
/** What the public page may know about a round: no roster, no key, no other taker. */
export function examLinkView(model: InstructorModel, rawCode: string, now: string) {
  const session = sessionByLinkCode(model, rawCode),
    snapshot = session && deliverySnapshot(model, session);
  if (!session || !snapshot) return null;
  return {
    sessionId: session.id,
    revision: session.revision,
    name: session.settings.name,
    title: snapshot.title,
    teacherName: model.teachingCohorts.find((c) => c.id === session.classId)?.instructorName,
    opensAt: session.settings.opensAt,
    closesAt: session.settings.closesAt,
    durationMinutes: session.settings.durationMinutes,
    maxAttempts: session.settings.maxAttempts,
    questionCount: snapshot.questionRevisionIds.length,
    maximum: deliveryMaximum(model, session),
    availability: availabilityOf(session, Date.parse(now)),
  };
}
export type ExamLinkView = NonNullable<ReturnType<typeof examLinkView>>;

/** True when the signed-in user owns the exam the link opens: they preview it, they do not take it. */
export function isRoundOwner(model: InstructorModel, rawCode: string, userId: string): boolean {
  const session = sessionByLinkCode(model, rawCode),
    snapshot = session && deliverySnapshot(model, session);
  return Boolean(userId && snapshot && snapshot.ownerId === userId);
}
