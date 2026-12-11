import {
  LEARNER_ERRORS as E,
  LEARNER_IDENTITIES,
  LEARNER_NOW,
  LEARNER_OUTCOMES as O,
  LEARNER_PERSONAS,
} from "../preview/learnerPreview.constants";
import type { LearnerPreviewModel } from "../preview/learnerPreview.types";
import type { LearnerWorkflowActor, LearnerWorkflowTransition } from "../preview/learnerWorkflow.types";
import { LEARNER_PRIVACY_STATES as S, PRIVACY_NOTE_LIMIT } from "./privacy.constants";
import type { PrivacyCommand } from "./privacy.types";
export function applyPrivacyCommand(
  model: LearnerPreviewModel,
  command: PrivacyCommand,
  actor: LearnerWorkflowActor,
): LearnerWorkflowTransition {
  const fail = (error: (typeof E)[keyof typeof E]): LearnerWorkflowTransition => ({
    model,
    result: { ok: false, error },
  });
  const ownerId = LEARNER_IDENTITIES[actor.persona].id;
  if (actor.persona === LEARNER_PERSONAS.NONE) return fail(E.NOT_FOUND);
  if (!command.confirmed || command.note.length > PRIVACY_NOTE_LIMIT) return fail(E.REQUIRED);
  const terminal = [S.COMPLETED, S.REJECTED, S.FAILED];
  const existing = model.privacyRequests.find(
    (item) =>
      item.ownerId === ownerId &&
      item.kind === command.requestKind &&
      item.scope === command.scope &&
      !terminal.some((state) => state === item.state),
  );
  if (existing) return { model, result: { ok: true, id: existing.id, duplicate: true } };
  if (actor.outcome !== O.SUCCESS) return fail(actor.outcome);
  const id = `privacy-${ownerId}-${model.revision}`;
  return {
    model: {
      ...model,
      revision: model.revision + 1,
      privacyRequests: [
        ...model.privacyRequests,
        {
          id,
          ownerId,
          kind: command.requestKind,
          scope: command.scope,
          note: command.note.trim(),
          state: S.VERIFICATION,
          at: LEARNER_NOW,
          timeline: [
            { state: S.REQUESTED, at: LEARNER_NOW },
            { state: S.VERIFICATION, at: LEARNER_NOW },
          ],
        },
      ],
    },
    result: { ok: true, id },
  };
}
