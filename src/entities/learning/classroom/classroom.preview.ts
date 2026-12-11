import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { AssessmentSession } from "@/entities/instructor/sessions/assessmentSession.types";
import { applySessionCommand } from "@/entities/instructor/sessions/assessmentSession.preview";
import {
  SESSION_ACTIONS as SA,
  SESSION_STATES as SS,
} from "@/entities/instructor/sessions/assessmentSession.constants";
import {
  classroomClass,
  classroomRoom,
  classroomTeacher,
  classroomMember,
  classroomActive,
  classroomQuestionAllowed,
} from "./classroom.access";
import { createClassroomDelivery, settleClassroomRound } from "./classroom.delivery";
import {
  CLASSROOM_ACTIONS as A,
  CLASSROOM_ERRORS as E,
  CLASSROOM_LIMITS as L,
  CLASSROOM_IDS as I,
  CLASSROOM_JOIN_MODES as J,
  CLASSROOM_ROUND_KINDS as K,
  CLASSROOM_ROUND_STATES as RS,
  CLASSROOM_QUESTION_STATES as QS,
  CLASSROOM_UNDERSTANDING as U,
  CLASSROOM_EXIT_POLICIES as XP,
} from "./classroom.constants";
import type { ClassroomActor, ClassroomCommand, ClassroomData, ClassroomResult } from "./classroom.types";
function updateRoom(
  model: InstructorModel,
  session: AssessmentSession,
  classroom: ClassroomData,
): InstructorModel {
  return {
    ...model,
    assessmentSessions: model.assessmentSessions.map((s) =>
      s.id === session.id ? { ...s, classroom, revision: s.revision + 1 } : s,
    ),
  };
}
export function applyClassroom(
  model: InstructorModel,
  command: ClassroomCommand,
  actor: ClassroomActor,
): ClassroomResult {
  const fail = (error: (typeof E)[keyof typeof E]): ClassroomResult => ({
    model,
    outcome: { ok: false, error },
  });
  const now = Date.parse(actor.now);
  if (!actor.available || !actor.userId || !Number.isFinite(now)) return fail(E.ACCESS);
  if (actor.outcome !== "success") return fail(actor.outcome === "conflict" ? E.STALE : E.STATE);
  if (command.kind === A.CREATE) {
    const cohort = classroomClass(model, command.classId, actor);
    if (!cohort) return fail(E.ACCESS);
    if (
      !command.title.trim() ||
      command.title.length > L.TITLE ||
      !Number.isInteger(command.minutes) ||
      command.minutes < 1 ||
      command.minutes > L.MINUTES ||
      !Object.values(J).includes(command.joinMode) ||
      !cohort.members.length ||
      cohort.members.length > L.PARTICIPANTS
    )
      return fail(E.REQUIRED);
    if (
      model.assessmentSessions.filter(
        (s) => s.classroom && s.source.kind === "classroom" && s.source.ownerId === actor.userId,
      ).length >= L.SESSIONS ||
      model.assessmentSessions.some(
        (s) =>
          s.classroom &&
          s.classId === cohort.id &&
          s.state === SS.OPEN &&
          Date.parse(s.settings.closesAt) > now,
      )
    )
      return fail(E.LIMIT);
    const data: ClassroomData = {
      createdAt: actor.now,
      joinCode: I.CODE + model.contentNamespace + ":" + model.sessionSequence,
      joinMode: command.joinMode,
      joinedIds: [],
      rounds: [],
      activeRoundId: null,
      questions: [],
      exits: [],
      tickets: [],
      rates: {},
    };
    const delivery = createClassroomDelivery(
      model,
      { kind: "classroom", assessmentId: data.joinCode, ownerId: actor.userId, scope: cohort.scope },
      cohort.id,
      command.title.trim(),
      new Date(now + command.minutes * L.MINUTE_MS).toISOString(),
      actor,
      data,
    );
    return delivery
      ? { model: delivery.model, outcome: { ok: true, sessionId: delivery.sessionId } }
      : fail(E.REQUIRED);
  }
  const room = classroomRoom(model, command.sessionId);
  if (!room) return fail(E.ACCESS);
  const teacher = classroomTeacher(model, room.session.id, actor),
    member = classroomMember(model, room.session.id, actor);
  if (!teacher && !member) return fail(E.ACCESS);
  const { session, data } = room;
  if (command.kind === A.JOIN && data.joinedIds.includes(actor.userId))
    return { model, outcome: { ok: true, sessionId: session.id } };
  if (
    command.kind === A.VOTE &&
    member &&
    data.joinedIds.includes(actor.userId) &&
    data.questions.some((q) => q.id === command.questionId && q.voters.includes(actor.userId))
  )
    return { model, outcome: { ok: true } };
  if (command.kind !== A.JOIN && command.expectedRevision !== session.revision) return fail(E.STALE);
  if (command.kind === A.REOPEN) {
    if (
      !teacher ||
      session.state !== SS.CLOSED ||
      !Number.isInteger(command.minutes) ||
      command.minutes < 1 ||
      now + command.minutes * L.MINUTE_MS > Date.parse(data.createdAt) + L.MINUTES * L.MINUTE_MS
    )
      return fail(E.STATE);
    return {
      model: {
        ...model,
        assessmentSessions: model.assessmentSessions.map((s) =>
          s === session
            ? {
                ...s,
                state: SS.OPEN,
                revision: s.revision + 1,
                settings: {
                  ...s.settings,
                  closesAt: new Date(now + command.minutes * L.MINUTE_MS).toISOString(),
                },
              }
            : s,
        ),
      },
      outcome: { ok: true },
    };
  }
  if (!classroomActive(room, actor.now) && command.kind !== A.CLOSE) return fail(E.CLOSED);
  if (command.kind === A.JOIN) {
    if (!member || (data.joinMode === J.CODE && command.code?.trim() !== data.joinCode))
      return fail(E.ACCESS);
    return {
      model: updateRoom(model, session, { ...data, joinedIds: [...data.joinedIds, actor.userId] }),
      outcome: { ok: true, sessionId: session.id },
    };
  }
  const teacherAction =
    command.kind === A.ROUND ||
    command.kind === A.END_ROUND ||
    command.kind === A.CLOSE ||
    command.kind === A.MODERATE ||
    command.kind === A.EXIT_CONFIG;
  if ((teacherAction && !teacher) || (!teacherAction && (!member || !data.joinedIds.includes(actor.userId))))
    return fail(E.ACCESS);
  if (
    command.kind === A.VOTE &&
    data.questions.some((q) => q.id === command.questionId && q.voters.includes(actor.userId))
  )
    return { model, outcome: { ok: true } };
  if (
    command.kind === A.UNDERSTANDING &&
    data.rounds.some((r) => r.id === command.roundId && r.reports.some((p) => p.userId === actor.userId))
  )
    return fail(E.DUPLICATE);
  const rate = data.rates[actor.userId],
    window = rate && now - Date.parse(rate.since) < L.MINUTE_MS ? rate : { since: actor.now, count: 0 };
  if (window.count >= L.COMMANDS_PER_MINUTE) return fail(E.RATE);
  const draft: ClassroomData = {
    ...structuredClone(data),
    rates: { ...data.rates, [actor.userId]: { since: window.since, count: window.count + 1 } },
  };
  let next = model;
  if (command.kind === A.CLOSE || command.kind === A.END_ROUND) {
    if (
      (command.kind === A.END_ROUND && !data.activeRoundId) ||
      (command.kind === A.CLOSE && session.state !== SS.OPEN)
    )
      return fail(E.STATE);
    next = settleClassroomRound(model, session, actor.now);
    draft.rounds = draft.rounds.map((r) => (r.id === draft.activeRoundId ? { ...r, state: RS.CLOSED } : r));
    draft.activeRoundId = null;
    if (command.kind === A.CLOSE) {
      const closed = applySessionCommand(
        next,
        {
          kind: SA.CLOSE,
          sessionId: session.id,
          expectedRevision: session.revision,
          reason: "End classroom session and stop new responses",
          confirmed: true,
        },
        { ...actor, displayName: actor.name },
      );
      if (!closed.ok) return fail(E.STATE);
      next = closed.model;
    }
  } else if (command.kind === A.ROUND) {
    if (
      data.activeRoundId ||
      data.rounds.length >= L.ROUNDS ||
      !Object.values(K).includes(command.roundKind) ||
      !command.prompt.trim() ||
      command.prompt.length > L.TEXT ||
      !Number.isInteger(command.minutes) ||
      command.minutes < 1 ||
      command.minutes > L.ROUND_MINUTES
    )
      return fail(E.REQUIRED);
    if (
      command.roundKind === K.OBJECTIVE &&
      (!command.questionRevisionId ||
        !classroomQuestionAllowed(model, session.classId ?? "", command.questionRevisionId, actor))
    )
      return fail(E.SOURCE);
    const id = session.id + I.ROUND + (data.rounds.length + 1),
      closesAt = new Date(
        Math.min(Date.parse(session.settings.closesAt), now + command.minutes * L.MINUTE_MS),
      ).toISOString();
    let childId: string | undefined;
    if (command.roundKind === K.OBJECTIVE && command.questionRevisionId) {
      const delivery = createClassroomDelivery(
        model,
        {
          ...room.source,
          assessmentId: id,
          parentSessionId: session.id,
          roundId: id,
          questionRevisionId: command.questionRevisionId,
        },
        session.classId ?? "",
        command.prompt,
        closesAt,
        actor,
      );
      if (!delivery) return fail(E.SOURCE);
      next = delivery.model;
      childId = delivery.sessionId;
      next = {
        ...next,
        questionBank: next.questionBank.map((q) => ({
          ...q,
          revisions: q.revisions.map((r) =>
            r.id === command.questionRevisionId ? { ...r, sealed: true } : r,
          ),
        })),
      };
    }
    draft.rounds.push({
      id,
      number: data.rounds.length + 1,
      prompt: command.prompt.trim(),
      kind: command.roundKind,
      state: RS.OPEN,
      at: actor.now,
      closesAt,
      sessionId: childId,
      reports: [],
    });
    draft.activeRoundId = id;
  } else if (command.kind === A.UNDERSTANDING) {
    const round = draft.rounds.find(
      (r) =>
        r.id === command.roundId &&
        r.id === draft.activeRoundId &&
        r.kind === K.UNDERSTANDING &&
        r.state === RS.OPEN &&
        now < Date.parse(r.closesAt),
    );
    if (!round || !Object.values(U).includes(command.value)) return fail(E.STATE);
    round.reports.push({ userId: actor.userId, value: command.value, at: actor.now });
  } else if (command.kind === A.QUESTION) {
    if (
      !command.text.trim() ||
      command.text.length > L.TEXT ||
      draft.questions.length >= L.QUESTIONS ||
      typeof command.anonymous !== "boolean"
    )
      return fail(E.LIMIT);
    draft.questions.push({
      id: session.id + I.QUESTION + (draft.questions.length + 1),
      senderId: actor.userId,
      text: command.text.trim(),
      anonymous: command.anonymous,
      at: actor.now,
      voters: [],
      state: QS.OPEN,
    });
  } else if (command.kind === A.VOTE) {
    const question = draft.questions.find((q) => q.id === command.questionId && q.state !== QS.HIDDEN);
    if (
      !question ||
      question.senderId === actor.userId ||
      draft.questions.filter((q) => q.voters.includes(actor.userId)).length >= L.VOTES
    )
      return fail(E.LIMIT);
    question.voters.push(actor.userId);
  } else if (command.kind === A.MODERATE) {
    const question = draft.questions.find((q) => q.id === command.questionId);
    if (!question || !Object.values(QS).includes(command.state)) return fail(E.STATE);
    question.state = command.state;
  } else if (command.kind === A.EXIT_CONFIG) {
    if (
      !command.prompts.length ||
      command.prompts.length > L.EXIT_PROMPTS ||
      command.prompts.some((p) => !p.trim() || p.length > L.TEXT) ||
      new Set(command.prompts.map((p) => p.trim())).size !== command.prompts.length ||
      !Object.values(XP).includes(command.policy) ||
      !Number.isFinite(Date.parse(command.dueAt)) ||
      Date.parse(command.dueAt) <= now ||
      Date.parse(command.dueAt) > Date.parse(session.settings.closesAt) ||
      draft.exits.length >= L.EXIT_EDITIONS
    )
      return fail(E.REQUIRED);
    draft.exits.push({
      id: session.id + I.EXIT + (draft.exits.length + 1),
      prompts: command.prompts.map((p) => p.trim()),
      dueAt: command.dueAt,
      policy: command.policy,
      at: actor.now,
    });
  } else if (command.kind === A.EXIT) {
    const exit = draft.exits.at(-1);
    if (
      !exit ||
      exit.id !== command.editionId ||
      draft.tickets.some((t) => t.userId === actor.userId && t.editionId === exit.id)
    )
      return fail(E.DUPLICATE);
    const late = now >= Date.parse(exit.dueAt);
    if (late && exit.policy === XP.REJECT) return fail(E.CLOSED);
    if (
      command.answers.length !== exit.prompts.length ||
      command.answers.some((a) => !a.trim() || a.length > L.TEXT)
    )
      return fail(E.REQUIRED);
    draft.tickets.push({
      userId: actor.userId,
      editionId: exit.id,
      answers: command.answers.map((a) => a.trim()),
      at: actor.now,
      late,
    });
  }
  const updated = next.assessmentSessions.find((s) => s.id === session.id);
  if (!updated) return fail(E.STATE);
  return { model: updateRoom(next, updated, draft), outcome: { ok: true, sessionId: session.id } };
}
