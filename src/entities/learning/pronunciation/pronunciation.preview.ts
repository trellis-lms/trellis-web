import {
  LEARNER_ERRORS as E,
  LEARNER_IDENTITIES,
  LEARNER_NOW,
  LEARNER_OUTCOMES as O,
  LEARNER_PERSONAS,
} from "../preview/learnerPreview.constants";
import { learnerCanReadSource } from "../preview/learnerPreview.selectors";
import type { LearnerPreviewModel } from "../preview/learnerPreview.types";
import type { LearnerWorkflowActor, LearnerWorkflowTransition } from "../preview/learnerWorkflow.types";
import { PRONUNCIATION_ACTIONS as A, PRONUNCIATION_MODES as M } from "./pronunciation.constants";
import { PRONUNCIATION_PROMPTS } from "./pronunciation.fixtures";
import type { PronunciationCommand } from "./pronunciation.types";
export function applyPronunciationCommand(
  model: LearnerPreviewModel,
  command: PronunciationCommand,
  actor: LearnerWorkflowActor,
): LearnerWorkflowTransition {
  const fail = (error: (typeof E)[keyof typeof E]): LearnerWorkflowTransition => ({
    model,
    result: { ok: false, error },
  });
  const ownerId = LEARNER_IDENTITIES[actor.persona].id;
  if (actor.persona === LEARNER_PERSONAS.NONE) return fail(E.NOT_FOUND);
  if (command.kind === A.REMOVE) {
    const existing = model.pronunciationAttempts.find(
      (item) => item.id === command.id && item.ownerId === ownerId,
    );
    if (!existing) return fail(E.NOT_FOUND);
    if (actor.outcome !== O.SUCCESS) return fail(actor.outcome);
    return {
      model: {
        ...model,
        revision: model.revision + 1,
        pronunciationAttempts: model.pronunciationAttempts.filter((item) => item.id !== existing.id),
      },
      result: { ok: true, id: existing.id },
    };
  }
  if (!model.preferences[ownerId]?.voice) return fail(E.CONSENT);
  if ([M.DENIED, M.NO_DEVICE, M.NO_AUDIO, M.INVALID].some((mode) => mode === command.mode))
    return fail(E.REQUIRED);
  const prompt = PRONUNCIATION_PROMPTS.find((item) => item.id === command.promptId);
  const source = model.sources.find((item) => item.id === prompt?.sourceId);
  if (!prompt || !source || !learnerCanReadSource(model, actor.persona, actor.access, source))
    return fail(E.NOT_FOUND);
  if (
    command.previousId &&
    !model.pronunciationAttempts.some(
      (item) => item.id === command.previousId && item.ownerId === ownerId && item.promptId === prompt.id,
    )
  )
    return fail(E.NOT_FOUND);
  const existing = model.pronunciationAttempts.find(
    (item) => item.id === command.requestId && item.ownerId === ownerId,
  );
  if (existing) return { model, result: { ok: true, id: existing.id, duplicate: true } };
  if (actor.outcome !== O.SUCCESS) return fail(actor.outcome);
  return {
    model: {
      ...model,
      revision: model.revision + 1,
      pronunciationAttempts: [
        ...model.pronunciationAttempts,
        {
          id: command.requestId,
          ownerId,
          promptId: prompt.id,
          mode: command.mode,
          focus: command.focus,
          previousId: command.previousId,
          at: LEARNER_NOW,
        },
      ],
    },
    result: { ok: true, id: command.requestId },
  };
}
