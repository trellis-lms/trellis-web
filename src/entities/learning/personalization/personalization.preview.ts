import { courseStudySessions } from "./examPrep.tasks";
import {
  LEARNER_ERRORS as E,
  LEARNER_IDENTITIES,
  LEARNER_OUTCOMES as O,
  LEARNER_PERSONAS,
  LEARNER_NOW,
} from "../preview/learnerPreview.constants";
import type { LearnerPreviewModel } from "../preview/learnerPreview.types";
import type { LearnerWorkflowActor, LearnerWorkflowTransition } from "../preview/learnerWorkflow.types";
import { DAILY_MINUTES, LEARNING_GOALS, PLAN_ACTIONS as A, STUDY_DAYS } from "./personalization.constants";
import { practiceLessonAvailable } from "./personalization.selectors";
import type { PlanCommand } from "./personalization.types";
export function applyPlanCommand(
  model: LearnerPreviewModel,
  command: PlanCommand,
  actor: LearnerWorkflowActor,
): LearnerWorkflowTransition {
  const fail = (error: (typeof E)[keyof typeof E]): LearnerWorkflowTransition => ({
    model,
    result: { ok: false, error },
  });
  const ownerId = LEARNER_IDENTITIES[actor.persona].id;
  if (actor.persona === LEARNER_PERSONAS.NONE) return fail(E.NOT_FOUND);
  if (command.kind === A.PREFERENCES) {
    const existing = model.preferences[ownerId];
    if (!existing || existing.revision !== command.revision) return fail(E.CONFLICT);
    if (
      !DAILY_MINUTES.some((value) => value === command.value.dailyMinutes) ||
      !Object.values(LEARNING_GOALS).includes(command.value.goal)
    )
      return fail(E.REQUIRED);
    if (actor.outcome !== O.SUCCESS) return fail(actor.outcome);
    return {
      model: {
        ...model,
        revision: model.revision + 1,
        preferences: {
          ...model.preferences,
          [ownerId]: {
            ...command.value,
            revision: existing.revision + 1,
            updatedAt: actor.now ?? LEARNER_NOW,
          },
        },
      },
      result: { ok: true },
    };
  }
  if (command.kind === A.REMOVE) {
    const existing = courseStudySessions(model).find(
      (item) => item.id === command.id && item.ownerId === ownerId,
    );
    if (!existing) return fail(E.NOT_FOUND);
    if (actor.outcome !== O.SUCCESS) return fail(actor.outcome);
    return {
      model: {
        ...model,
        revision: model.revision + 1,
        studySessions: model.studySessions.filter((item) => item.id !== existing.id),
      },
      result: { ok: true, id: existing.id },
    };
  }
  const course = model.courses.find(
    (item) =>
      item.slug === command.courseSlug &&
      practiceLessonAvailable(model, actor.persona, actor.access, item, command.lessonId),
  );
  if (!course) return fail(E.NOT_FOUND);
  if (!STUDY_DAYS.includes(command.day) || !DAILY_MINUTES.some((value) => value === command.minutes))
    return fail(E.REQUIRED);
  const existing = courseStudySessions(model).find(
    (item) =>
      item.ownerId === ownerId &&
      item.courseSlug === course.slug &&
      item.lessonId === command.lessonId &&
      item.day === command.day,
  );
  if (existing) return { model, result: { ok: true, id: existing.id, duplicate: true } };
  if (actor.outcome !== O.SUCCESS) return fail(actor.outcome);
  const id = `plan-${ownerId}-${model.revision}`;
  return {
    model: {
      ...model,
      revision: model.revision + 1,
      studySessions: [
        ...model.studySessions,
        {
          id,
          ownerId,
          courseSlug: course.slug,
          lessonId: command.lessonId,
          day: command.day,
          minutes: command.minutes,
        },
      ],
    },
    result: { ok: true, id },
  };
}
