import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { participantResult } from "@/entities/instructor/sessions/assessmentSession.selectors";
import { deliveryMaximum } from "../assessment/assessmentDelivery.selectors";
import { classroomRoom, classroomTeacher, classroomMember, classroomActive } from "./classroom.access";
import type { ClassroomActor } from "./classroom.types";
import {
  CLASSROOM_QUESTION_STATES as Q,
  CLASSROOM_ROUND_KINDS as K,
  CLASSROOM_UNDERSTANDING as U,
  CLASSROOM_LIMITS as L,
} from "./classroom.constants";
/** Sender IDs, voter IDs, peer exit answers and answer keys are never included in the learner projection. */
export function classroomView(
  model: InstructorModel,
  id: string,
  actor: ClassroomActor,
  questionPage = 0,
  exitPage = 0,
) {
  const room = classroomRoom(model, id),
    teacher = classroomTeacher(model, id, actor);
  if (!room || (!teacher && !classroomMember(model, id, actor))) return null;
  const { session, data } = room,
    joined = data.joinedIds.includes(actor.userId),
    active = classroomActive(room, actor.now);
  const current = data.rounds.find((r) => r.id === data.activeRoundId),
    exit = data.exits.at(-1);
  const questions = data.questions.filter(
    (q) => teacher || q.state !== Q.HIDDEN || q.senderId === actor.userId,
  );
  const questionsStart =
    Math.max(0, Math.min(Math.floor(questionPage), Math.ceil(questions.length / L.QUESTION_PAGE) - 1)) *
    L.QUESTION_PAGE;
  const tickets = exit ? data.tickets.filter((t) => t.editionId === exit.id) : [],
    ownTicket = tickets.find((t) => t.userId === actor.userId);
  const name = (userId: string) => session.participants.find((p) => p.userId === userId)?.name ?? "";
  const rounds = data.rounds.map((round) => {
    const child = model.assessmentSessions.find((s) => s.id === round.sessionId),
      results =
        child?.participants.flatMap((p) => {
          const result = participantResult(model, child, p);
          return result && !result.pending ? [result] : [];
        }) ?? [];
    return {
      id: round.id,
      sessionId: round.sessionId,
      number: round.number,
      kind: round.kind,
      state: round.state,
      ...(teacher
        ? {
            aggregate: {
              count: round.kind === K.UNDERSTANDING ? round.reports.length : results.length,
              correct: results.filter((r) => child && r.score === deliveryMaximum(model, child)).length,
              understanding: Object.fromEntries(
                Object.values(U).map((value) => [
                  value,
                  round.reports.filter((r) => r.value === value).length,
                ]),
              ),
            },
          }
        : {}),
    };
  });
  return {
    id: session.id,
    revision: session.revision,
    title: session.settings.name,
    classId: session.classId,
    className: model.teachingCohorts.find((c) => c.id === session.classId)?.name ?? "",
    role: teacher ? ("teacher" as const) : ("learner" as const),
    state: session.state,
    active,
    expired: Date.parse(actor.now) >= Date.parse(session.settings.closesAt),
    endsAt: session.settings.closesAt,
    joined,
    joinedCount: data.joinedIds.length,
    rosterCount: session.participants.length,
    joinMode: data.joinMode,
    ...(teacher ? { joinCode: data.joinCode } : {}),
    rounds,
    ...(current
      ? {
          current: {
            id: current.id,
            number: current.number,
            prompt: current.prompt,
            kind: current.kind,
            state: current.state,
            closesAt: current.closesAt,
            active: active && Date.parse(actor.now) < Date.parse(current.closesAt),
            sessionId: current.sessionId,
            ...(joined ? { response: current.reports.find((r) => r.userId === actor.userId)?.value } : {}),
          },
        }
      : {}),
    questions: questions.slice(questionsStart, questionsStart + L.QUESTION_PAGE).map((q) => ({
      id: q.id,
      text: q.text,
      anonymous: q.anonymous,
      senderName: teacher || !q.anonymous ? name(q.senderId) : null,
      own: q.senderId === actor.userId,
      votes: q.voters.length,
      voted: q.voters.includes(actor.userId),
      state: q.state,
      at: q.at,
    })),
    questionCount: questions.length,
    questionPage: questionsStart / L.QUESTION_PAGE,
    questionPages: Math.max(1, Math.ceil(questions.length / L.QUESTION_PAGE)),
    unresolved: data.questions.filter((q) => q.state === Q.OPEN).length,
    ...(exit
      ? {
          exit: {
            id: exit.id,
            number: data.exits.length,
            prompts: [...exit.prompts],
            policy: exit.policy,
            dueAt: exit.dueAt,
            responseCount: tickets.length,
            own: ownTicket
              ? { answers: [...ownTicket.answers], at: ownTicket.at, late: ownTicket.late }
              : undefined,
            ...(teacher
              ? {
                  tickets: tickets
                    .slice(Math.max(0, exitPage) * L.EXIT_PAGE, (Math.max(0, exitPage) + 1) * L.EXIT_PAGE)
                    .map((t) => ({ name: name(t.userId), answers: [...t.answers], at: t.at, late: t.late })),
                  pages: Math.max(1, Math.ceil(tickets.length / L.EXIT_PAGE)),
                }
              : {}),
          },
        }
      : {}),
  };
}
export type ClassroomView = NonNullable<ReturnType<typeof classroomView>>;
