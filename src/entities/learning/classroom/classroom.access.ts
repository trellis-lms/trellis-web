import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { RuntimeActor } from "../assessment/assessmentRuntime.types";
import { canReadTeachingCohort } from "@/entities/instructor/groups/teachingGroups.preview";
import { canWriteQuestionBank } from "@/entities/instructor/questions/questionBank.preview";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { INSTRUCTOR_PERSONAS as P } from "@/entities/instructor/model/instructor.constants";
import { SESSION_STATES } from "@/entities/instructor/sessions/assessmentSession.constants";
import { ASSESSMENT_SOURCE_KINDS as SOURCE } from "../assessment/assessmentDefinition.constants";
import { QUESTION_KINDS } from "../studio/studio.constants";
import { questionUsedInExam } from "../studyPacks/studyPack.sources";
import { validateQuestionPayload } from "../assessment/question.validation";
import type { ClassroomActor } from "./classroom.types";
import { CLASSROOM_ROUND_STATES } from "./classroom.constants";
export function classroomClass(model: InstructorModel, classId: string, actor: ClassroomActor) {
  return model.teachingCohorts.find(
    (c) =>
      c.id === classId &&
      c.instructorId === actor.userId &&
      (actor.persona === P.INSTRUCTOR || actor.persona === P.PERSONAL) &&
      (c.personal
        ? !c.personal.archived && actor.persona === P.PERSONAL
        : canReadTeachingCohort(actor.persona, c)),
  );
}
export function classroomRoom(model: InstructorModel, id: string) {
  const session = model.assessmentSessions.find((s) => s.id === id);
  return session?.source.kind === SOURCE.CLASSROOM && !session.source.parentSessionId && session.classroom
    ? { session, source: session.source, data: session.classroom }
    : null;
}
export function classroomTeacher(model: InstructorModel, id: string, actor: ClassroomActor) {
  const room = classroomRoom(model, id);
  return actor.available &&
    room &&
    room.source.ownerId === actor.userId &&
    classroomClass(model, room.session.classId ?? "", actor)
    ? room
    : null;
}
export function classroomMember(model: InstructorModel, id: string, actor: RuntimeActor) {
  const room = classroomRoom(model, id);
  if (!room || !actor.available || actor.userId === room.source.ownerId) return null;
  const participant = room.session.participants.find(
    (p) => p.userId === actor.userId && !p.restricted && !p.invalidated,
  );
  const cohort = model.teachingCohorts.find(
    (c) =>
      c.id === room.session.classId &&
      c.instructorId === room.source.ownerId &&
      !c.personal?.archived &&
      c.members.some((m) => m.id === actor.userId),
  );
  return participant && cohort ? room : null;
}
export function classroomActive(room: NonNullable<ReturnType<typeof classroomRoom>>, now: string) {
  return (
    room.session.state === SESSION_STATES.OPEN &&
    Date.parse(now) < Date.parse(room.session.settings.closesAt) &&
    Date.parse(now) >= Date.parse(room.session.settings.opensAt)
  );
}
export function classroomRoundAllowed(
  model: InstructorModel,
  parentId: string,
  roundId: string,
  actor: RuntimeActor,
  sessionId: string,
) {
  const room = classroomMember(model, parentId, actor),
    round = room?.data.rounds.find((r) => r.id === roundId);
  return Boolean(
    room &&
    classroomActive(room, actor.now) &&
    room.data.joinedIds.includes(actor.userId) &&
    room.data.activeRoundId === roundId &&
    round?.sessionId === sessionId &&
    round.state === CLASSROOM_ROUND_STATES.OPEN &&
    Date.parse(actor.now) < Date.parse(round.closesAt),
  );
}
export function classroomQuestionAllowed(
  model: InstructorModel,
  classId: string,
  revisionId: string,
  actor: ClassroomActor,
) {
  const cohort = classroomClass(model, classId, actor),
    entry = resolveQuestionRevision(model, revisionId),
    bank = entry && model.questionBanks.find((b) => b.id === entry.question.bankId);
  return Boolean(
    cohort &&
    entry &&
    bank &&
    bank.scope === cohort.scope &&
    canWriteQuestionBank(actor.persona, bank, actor.userId) &&
    entry.revision.payload.kind !== QUESTION_KINDS.ESSAY &&
    !validateQuestionPayload(entry.revision.payload) &&
    !questionUsedInExam(model, revisionId),
  );
}
