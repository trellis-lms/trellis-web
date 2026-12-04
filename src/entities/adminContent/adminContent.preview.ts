import { CAPABILITIES, OUTCOMES, PREVIEW_NOW } from "@/entities/identityAdmin/identityAdmin.constants";
import { visibleScope } from "@/entities/identityAdmin/identityAdmin.preview";
import {
  CONTENT_ACTIONS,
  CONTENT_ERRORS,
  DATASET_LICENSES,
  QUESTION_FLAGS,
  QUESTION_STATES,
  RIGHTS_STATES,
  QUESTION_MIN_OPTIONS,
} from "./adminContent.constants";
import type {
  ContentActor,
  ContentCommand,
  ContentError,
  ContentModel,
  ContentQuestion,
  ContentResult,
  Dataset,
  QuestionFlag,
} from "./adminContent.types";

export function datasetRightsApproved(dataset: Dataset): boolean {
  return (
    dataset.rights === RIGHTS_STATES.APPROVED &&
    dataset.license !== DATASET_LICENSES.UNKNOWN &&
    Boolean(dataset.evidence.trim())
  );
}
export function usableContentSource(model: ContentModel, id: string, version: number): boolean {
  const dataset = model.datasets.find((item) => item.id === id);
  return Boolean(
    dataset &&
    datasetRightsApproved(dataset) &&
    dataset.projectionId &&
    dataset.versions.some((item) => item.version === version),
  );
}
export function questionQualityFlags(model: ContentModel, question: ContentQuestion): QuestionFlag[] {
  const flags = [...question.flags];
  if (
    !question.options.some((option) => option.id === question.answerId) ||
    new Set(question.options.map((option) => option.id)).size !== question.options.length ||
    question.options.length < QUESTION_MIN_OPTIONS ||
    question.options.some((option) => !option.text.trim())
  ) {
    flags.push(QUESTION_FLAGS.ANSWER);
  }
  const normalize = (text: string) => text.trim().replace(/\s+/g, " ").toLowerCase();
  if (
    question.state === QUESTION_STATES.DRAFT &&
    model.questions.some(
      (item) =>
        item.id !== question.id &&
        item.familyId === question.familyId &&
        item.state !== QUESTION_STATES.REJECTED &&
        normalize(item.stem) === normalize(question.stem),
    )
  ) {
    flags.push(QUESTION_FLAGS.DUPLICATE);
  }
  return [...new Set(flags)];
}
function validation(model: ContentModel, command: ContentCommand, actor: ContentActor): ContentError | null {
  const questionCommand = command.kind === CONTENT_ACTIONS.APPROVE || command.kind === CONTENT_ACTIONS.REJECT;
  if (
    !actor.can(questionCommand ? CAPABILITIES.QUESTIONS_REVIEW : CAPABILITIES.DATASETS_WRITE) ||
    !actor.can(questionCommand ? CAPABILITIES.QUESTIONS_READ : CAPABILITIES.DATASETS_READ)
  ) {
    return CONTENT_ERRORS.FORBIDDEN;
  }
  if (!command.reason.trim() || !command.confirmed) {
    return CONTENT_ERRORS.REQUIRED;
  }
  if ("questionIds" in command) {
    if (!command.questionIds.length || new Set(command.questionIds).size !== command.questionIds.length) {
      return CONTENT_ERRORS.REQUIRED;
    }
    for (const id of command.questionIds) {
      const question = model.questions.find((item) => item.id === id);
      if (!question || !visibleScope(question.scope, actor.persona)) {
        return CONTENT_ERRORS.NOT_FOUND;
      }
      if (question.revision !== command.expectedRevisions[id]) {
        return CONTENT_ERRORS.CONFLICT;
      }
      if (question.usageReferences.length) {
        return CONTENT_ERRORS.PINNED;
      }
      if (question.state !== QUESTION_STATES.DRAFT) {
        return CONTENT_ERRORS.STATE;
      }
      if (command.kind === CONTENT_ACTIONS.APPROVE) {
        if (!actor.can(CAPABILITIES.QUESTION_ANSWERS)) {
          return CONTENT_ERRORS.FORBIDDEN;
        }
        if (
          !model.datasets.some(
            (dataset) => dataset.id === question.datasetId && dataset.scope === question.scope,
          ) ||
          !usableContentSource(model, question.datasetId, question.datasetVersion)
        ) {
          return CONTENT_ERRORS.RIGHTS;
        }
        if (questionQualityFlags(model, question).length) {
          return CONTENT_ERRORS.QUALITY;
        }
        if (!command.verifiedIds.includes(id)) {
          return CONTENT_ERRORS.ANSWER;
        }
      }
    }
    return null;
  }
  const dataset = model.datasets.find((item) => item.id === command.datasetId);
  if (!dataset || !visibleScope(dataset.scope, actor.persona)) {
    return CONTENT_ERRORS.NOT_FOUND;
  }
  if (dataset.revision !== command.expectedRevision) {
    return CONTENT_ERRORS.CONFLICT;
  }
  if (
    command.kind === CONTENT_ACTIONS.RIGHTS &&
    (command.license === DATASET_LICENSES.UNKNOWN ||
      !command.evidence.trim() ||
      !Object.values(DATASET_LICENSES).includes(command.license))
  ) {
    return CONTENT_ERRORS.LICENSE;
  }
  if (command.kind === CONTENT_ACTIONS.REVOKE && dataset.rights !== RIGHTS_STATES.APPROVED) {
    return CONTENT_ERRORS.STATE;
  }
  return null;
}
export function applyContentCommand(
  model: ContentModel,
  command: ContentCommand,
  actor: ContentActor,
): ContentResult {
  const error = validation(model, command, actor);
  if (error) {
    return { ok: false, error };
  }
  if (actor.outcome !== OUTCOMES.SUCCESS) {
    return {
      ok: false,
      error: actor.outcome === OUTCOMES.CONFLICT ? CONTENT_ERRORS.CONFLICT : CONTENT_ERRORS.FAILURE,
    };
  }
  const sequence = model.sequence + 1;
  const targets =
    "questionIds" in command
      ? model.questions.filter((item) => command.questionIds.includes(item.id))
      : model.datasets.filter((item) => item.id === command.datasetId);
  const next: ContentModel = {
    ...model,
    sequence,
    audit: [
      ...targets.map((item, index) => ({
        id: `content-audit-${sequence}-${index}`,
        action: command.kind,
        target: item.id,
        scope: item.scope,
        reason: command.reason.trim(),
        at: PREVIEW_NOW,
        correlationId: `content-change-${sequence}`,
      })),
      ...model.audit,
    ],
  };
  if ("questionIds" in command) {
    next.questions = model.questions.map((item) =>
      command.questionIds.includes(item.id)
        ? {
            ...item,
            state:
              command.kind === CONTENT_ACTIONS.APPROVE ? QUESTION_STATES.APPROVED : QUESTION_STATES.REJECTED,
            revision: item.revision + 1,
          }
        : item,
    );
  } else {
    next.datasets = model.datasets.map((item) =>
      item.id !== command.datasetId
        ? item
        : {
            ...item,
            revision: item.revision + 1,
            rightsHistory: [
              ...item.rightsHistory,
              {
                revision: item.revision + 1,
                rights:
                  command.kind === CONTENT_ACTIONS.REVOKE ? RIGHTS_STATES.REVOKED : RIGHTS_STATES.APPROVED,
                license: command.kind === CONTENT_ACTIONS.RIGHTS ? command.license : item.license,
                evidence: command.kind === CONTENT_ACTIONS.RIGHTS ? command.evidence.trim() : item.evidence,
                reason: command.reason.trim(),
                at: PREVIEW_NOW,
              },
            ],
            rights: command.kind === CONTENT_ACTIONS.REVOKE ? RIGHTS_STATES.REVOKED : RIGHTS_STATES.APPROVED,
            license: command.kind === CONTENT_ACTIONS.RIGHTS ? command.license : item.license,
            evidence: command.kind === CONTENT_ACTIONS.RIGHTS ? command.evidence.trim() : item.evidence,
          },
    );
  }
  return { ok: true, model: next };
}
