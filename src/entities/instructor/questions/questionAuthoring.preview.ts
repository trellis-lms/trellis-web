import {
  INSTRUCTOR_CAPABILITIES,
  INSTRUCTOR_ERRORS,
  INSTRUCTOR_NOW,
  INSTRUCTOR_OUTCOMES,
} from "../model/instructor.constants";
import { instructorCan } from "../model/instructor.preview";
import { QUESTION_ACTIONS, QUESTION_ERRORS } from "./questionAuthoring.constants";
import { canReadQuestion, questionRevisionFrozen } from "./questionAuthoring.selectors";
import {
  editableQuestionKind,
  questionPayloadOf,
  validateQuestionPayload,
} from "./questionAuthoring.validation";
import type { InstructorActor, InstructorModel } from "../model/instructor.types";
import type { AuthoredQuestion, QuestionCommand, QuestionResult } from "./questionAuthoring.types";
import { canWriteQuestionBank, createFirstBank } from "./questionBank.preview";
function applyQuestionTransition(
  model: InstructorModel,
  command: QuestionCommand,
  actor: InstructorActor,
): QuestionResult {
  const required = INSTRUCTOR_CAPABILITIES.QUESTION_WRITE;
  if (
    !instructorCan(actor.persona, required) ||
    !instructorCan(actor.persona, INSTRUCTOR_CAPABILITIES.ANSWER_READ)
  )
    return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
  const outcomeError = () => ({
    ok: false as const,
    error:
      actor.outcome === INSTRUCTOR_OUTCOMES.CONFLICT ? INSTRUCTOR_ERRORS.CONFLICT : INSTRUCTOR_ERRORS.FAILURE,
  });
  if (command.kind === QUESTION_ACTIONS.CREATE) {
    const bank = command.bankId
      ? model.questionBanks.find(
          (item) => item.id === command.bankId && canWriteQuestionBank(actor.persona, item, actor.userId),
        )
      : undefined;
    if (!bank) return { ok: false, error: INSTRUCTOR_ERRORS.NOT_FOUND };
    const existing = model.questionBank.find((item) => item.creationKey === command.creationKey);
    if (existing)
      return existing.bankId === bank.id
        ? { ok: true, model, questionId: existing.id, revisionId: existing.revisions[0]?.id ?? "" }
        : { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
    const payload = questionPayloadOf(command.value);
    const invalid = validateQuestionPayload(payload);
    if (invalid) return { ok: false, error: invalid };
    if (actor.outcome !== INSTRUCTOR_OUTCOMES.SUCCESS) return outcomeError();
    const id = `question-${model.contentNamespace ? `${model.contentNamespace}:` : ""}${model.questionSequence}`;
    const revisionId = `${id}:r1`;
    const question: AuthoredQuestion = {
      id,
      bankId: bank.id,
      creationKey: command.creationKey,
      revision: 1,
      revisions: [
        {
          sealed: false,
          id: revisionId,
          number: 1,
          at: INSTRUCTOR_NOW,
          author: actor.displayName ?? "",
          summary: "Created a question draft",
          payload,
        },
      ],
    };
    return {
      ok: true,
      questionId: id,
      revisionId,
      model: {
        ...model,
        questionSequence: model.questionSequence + 1,
        questionBank: [...model.questionBank, question],
      },
    };
  }
  const question = model.questionBank.find(
    (item) => item.id === command.questionId && canReadQuestion(model, actor.persona, item, actor.userId),
  );
  if (!question) return { ok: false, error: INSTRUCTOR_ERRORS.NOT_FOUND };
  if (
    question.bankId &&
    !model.questionBanks.some(
      (bank) => bank.id === question.bankId && canWriteQuestionBank(actor.persona, bank, actor.userId),
    )
  )
    return { ok: false, error: INSTRUCTOR_ERRORS.NOT_FOUND };
  if (question.revision !== command.expectedRevision) return { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
  if (command.kind === QUESTION_ACTIONS.REVISE) {
    const source = question.revisions.find((item) => item.id === command.sourceRevisionId);
    if (!source) return { ok: false, error: INSTRUCTOR_ERRORS.NOT_FOUND };
    if (!editableQuestionKind(source.payload.kind)) return { ok: false, error: QUESTION_ERRORS.UNSUPPORTED };
    if (question.revisions.some((item) => !questionRevisionFrozen(model, item.id)))
      return { ok: false, error: QUESTION_ERRORS.EXISTS };
    if (!command.summary.trim() || !command.confirmed) return { ok: false, error: QUESTION_ERRORS.CONFIRM };
    if (actor.outcome !== INSTRUCTOR_OUTCOMES.SUCCESS) return outcomeError();
    const number = Math.max(...question.revisions.map((item) => item.number)) + 1;
    const revisionId = `${question.id}:r${number}`;
    const revision = {
      sealed: false,
      id: revisionId,
      number,
      at: INSTRUCTOR_NOW,
      author: actor.displayName ?? "",
      summary: command.summary.trim(),
      payload: structuredClone(source.payload),
    };
    return {
      ok: true,
      questionId: question.id,
      revisionId,
      model: {
        ...model,
        questionBank: model.questionBank.map((item) =>
          item !== question
            ? item
            : { ...item, revision: item.revision + 1, revisions: [...item.revisions, revision] },
        ),
      },
    };
  }
  const revision = question.revisions.find((item) => item.id === command.revisionId);
  if (!revision) return { ok: false, error: INSTRUCTOR_ERRORS.NOT_FOUND };
  if (questionRevisionFrozen(model, revision.id)) return { ok: false, error: QUESTION_ERRORS.FROZEN };
  const payload = questionPayloadOf(command.value);
  const invalid = validateQuestionPayload(payload);
  if (invalid) return { ok: false, error: invalid };
  if (!editableQuestionKind(revision.payload.kind)) return { ok: false, error: QUESTION_ERRORS.UNSUPPORTED };
  if (actor.outcome !== INSTRUCTOR_OUTCOMES.SUCCESS) return outcomeError();
  return {
    ok: true,
    questionId: question.id,
    revisionId: revision.id,
    model: {
      ...model,
      questionBank: model.questionBank.map((item) =>
        item !== question
          ? item
          : {
              ...item,
              revision: item.revision + 1,
              revisions: item.revisions.map((entry) =>
                entry !== revision ? entry : { ...entry, payload, at: INSTRUCTOR_NOW },
              ),
            },
      ),
    },
  };
}

export function applyQuestionCommand(
  model: InstructorModel,
  command: QuestionCommand,
  actor: InstructorActor,
): QuestionResult {
  const first =
    command.kind === QUESTION_ACTIONS.CREATE && !command.bankId && command.newBank
      ? createFirstBank(model, command.newBank, actor)
      : null;
  const result = applyQuestionTransition(
    first?.model ?? model,
    first && command.kind === QUESTION_ACTIONS.CREATE ? { ...command, bankId: first.bankId } : command,
    actor,
  );
  if (
    !result.ok ||
    result.model === model ||
    ![QUESTION_ACTIONS.CREATE, QUESTION_ACTIONS.SAVE, QUESTION_ACTIONS.REVISE].some(
      (kind) => kind === command.kind,
    )
  )
    return result;
  const bankId = result.model.questionBank.find((question) => question.id === result.questionId)?.bankId;
  return {
    ...result,
    model: {
      ...result.model,
      questionBanks: result.model.questionBanks.map((bank) =>
        bank.id === bankId ? { ...bank, revision: bank.revision + 1 } : bank,
      ),
    },
  };
}
