import {
  LEARNER_ERRORS as E,
  LEARNER_IDENTITIES,
  LEARNER_NOW,
  LEARNER_OUTCOMES as O,
  LEARNER_PERSONAS,
} from "../preview/learnerPreview.constants";
import { learnerCanReadSource } from "../preview/learnerPreview.selectors";
import { practiceLessonAvailable } from "../personalization/personalization.selectors";
import type { LearnerPreviewModel } from "../preview/learnerPreview.types";
import type { LearnerWorkflowActor, LearnerWorkflowTransition } from "../preview/learnerWorkflow.types";
import {
  TUTOR_ACTIONS as A,
  TUTOR_MODES as M,
  TUTOR_PROMPTS as P,
  TUTOR_STATES as S,
  TUTOR_QUESTION_LIMIT,
  TUTOR_NOTE_LIMIT,
} from "./tutor.constants";
import type { TutorCommand, TutorExchange } from "./tutor.types";
export function tutorExchangeReadable(
  model: LearnerPreviewModel,
  actor: LearnerWorkflowActor,
  exchange: TutorExchange,
): boolean {
  const course = model.courses.find((item) => item.slug === exchange.courseSlug);
  return Boolean(
    exchange.ownerId === LEARNER_IDENTITIES[actor.persona].id &&
    course &&
    course.version === exchange.version &&
    practiceLessonAvailable(model, actor.persona, actor.access, course, exchange.lessonId) &&
    exchange.sourceIds.every((id) => {
      const source = model.sources.find((item) => item.id === id);
      return source && learnerCanReadSource(model, actor.persona, actor.access, source);
    }),
  );
}
export function applyTutorCommand(
  model: LearnerPreviewModel,
  command: TutorCommand,
  actor: LearnerWorkflowActor,
): LearnerWorkflowTransition {
  const fail = (error: (typeof E)[keyof typeof E]): LearnerWorkflowTransition => ({
    model,
    result: { ok: false, error },
  });
  const ownerId = LEARNER_IDENTITIES[actor.persona].id;
  if (actor.persona === LEARNER_PERSONAS.NONE) return fail(E.NOT_FOUND);
  if (command.kind === A.CLEAR) {
    if (actor.outcome !== O.SUCCESS) return fail(actor.outcome);
    const removed = model.tutorExchanges.filter(
      (item) =>
        item.ownerId === ownerId &&
        item.courseSlug === command.courseSlug &&
        item.lessonId === command.lessonId,
    );
    return {
      model: {
        ...model,
        revision: model.revision + 1,
        tutorExchanges: model.tutorExchanges.filter((item) => !removed.includes(item)),
      },
      result: { ok: true },
    };
  }
  if (command.kind !== A.ASK) {
    const exchange = model.tutorExchanges.find(
      (item) =>
        item.id === command.exchangeId &&
        tutorExchangeReadable(model, actor, item) &&
        item.state === S.ANSWER,
    );
    if (!exchange) return fail(E.NOT_FOUND);
    if (command.kind === A.REPORT) {
      if (command.note.length > TUTOR_NOTE_LIMIT) return fail(E.REQUIRED);
      const existing = model.tutorReports.find(
        (item) => item.ownerId === ownerId && item.exchangeId === exchange.id,
      );
      if (existing) return { model, result: { ok: true, id: existing.id, duplicate: true } };
      if (actor.outcome !== O.SUCCESS) return fail(actor.outcome);
      const id = `report-${exchange.id}`;
      return {
        model: {
          ...model,
          revision: model.revision + 1,
          tutorReports: [
            ...model.tutorReports,
            {
              id,
              ownerId,
              exchangeId: exchange.id,
              reason: command.reason,
              note: command.note.trim(),
              at: LEARNER_NOW,
              sourceVersions: model.sources
                .filter((item) => exchange.sourceIds.includes(item.id))
                .map((item) => ({ id: item.id, version: item.version })),
            },
          ],
        },
        result: { ok: true, id },
      };
    }
    if (actor.outcome !== O.SUCCESS) return fail(actor.outcome);
    return {
      model: {
        ...model,
        revision: model.revision + 1,
        tutorExchanges: model.tutorExchanges.map((item) =>
          item.id === exchange.id ? { ...item, feedback: command.value } : item,
        ),
      },
      result: { ok: true, id: exchange.id },
    };
  }
  const existing = model.tutorExchanges.find(
    (item) => item.id === command.requestId && item.ownerId === ownerId,
  );
  if (existing) return { model, result: { ok: true, id: existing.id, duplicate: true } };
  const course = model.courses.find(
    (item) =>
      item.slug === command.courseSlug &&
      practiceLessonAvailable(model, actor.persona, actor.access, item, command.lessonId),
  );
  const lesson = course?.lessons.find((item) => item.id === command.lessonId);
  if (!course || !lesson) return fail(E.NOT_FOUND);
  if (
    command.prompt === P.CUSTOM &&
    (!command.question.trim() || command.question.length > TUTOR_QUESTION_LIMIT)
  )
    return fail(E.REQUIRED);
  if (actor.outcome !== O.SUCCESS) return fail(actor.outcome);
  const state =
    command.prompt === P.QUIZ
      ? S.REFUSED
      : command.mode !== M.AVAILABLE
        ? command.mode
        : command.prompt === P.CUSTOM
          ? S.INSUFFICIENT
          : S.ANSWER;
  const sources = model.sources.filter(
    (item) =>
      lesson.sourceIds.includes(item.id) && learnerCanReadSource(model, actor.persona, actor.access, item),
  );
  const answer = state === S.ANSWER ? sources.map((item) => item.paragraph).join("\n\n") : "";
  const exchange: TutorExchange = {
    conversationId: `conversation-${ownerId}-${course.slug}-${lesson.id}`,
    id: command.requestId,
    ownerId,
    courseSlug: course.slug,
    lessonId: lesson.id,
    version: course.version,
    question: command.question.trim(),
    prompt: command.prompt,
    state,
    answer,
    sourceIds: state === S.ANSWER ? sources.map((item) => item.id) : [],
    at: LEARNER_NOW,
    retained: model.preferences[ownerId]?.tutorHistory ?? false,
    feedback: null,
  };
  return {
    model: { ...model, revision: model.revision + 1, tutorExchanges: [...model.tutorExchanges, exchange] },
    result: { ok: true, id: exchange.id },
  };
}
