import {
  INSTRUCTOR_CAPABILITIES,
  INSTRUCTOR_ERRORS,
  INSTRUCTOR_NOW,
  INSTRUCTOR_OUTCOMES,
} from "../model/instructor.constants";
import { instructorCan, instructorCanReadCourse } from "../model/instructor.preview";
import { VERSION_AUTHOR } from "../courses/courseVersion.constants";
import { QUESTION_ACTIONS, QUESTION_ERRORS } from "./questionAuthoring.constants";
import {
  canReadQuestion,
  questionRevisionFrozen,
  resolveQuestionRevision,
} from "./questionAuthoring.selectors";
import {
  editableQuestionKind,
  questionPayloadOf,
  validateQuestionPayload,
} from "./questionAuthoring.validation";
import type { InstructorActor, InstructorModel } from "../model/instructor.types";
import type { AuthoredQuestion, QuestionCommand, QuestionResult } from "./questionAuthoring.types";
import { canWriteQuestionBank } from "./questionBank.preview";
function applyQuestionTransition(
  model: InstructorModel,
  command: QuestionCommand,
  actor: InstructorActor,
): QuestionResult {
  const required =
    command.kind === QUESTION_ACTIONS.PIN ||
    command.kind === QUESTION_ACTIONS.ADD ||
    command.kind === QUESTION_ACTIONS.REMOVE
      ? INSTRUCTOR_CAPABILITIES.ASSESSMENT_WRITE
      : INSTRUCTOR_CAPABILITIES.QUESTION_WRITE;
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
  if (
    command.kind === QUESTION_ACTIONS.PIN ||
    command.kind === QUESTION_ACTIONS.ADD ||
    command.kind === QUESTION_ACTIONS.REMOVE
  ) {
    const course = model.courses.find(
      (item) => item.course.slug === command.courseSlug && instructorCanReadCourse(actor.persona, item),
    );
    if (!course) return { ok: false, error: INSTRUCTOR_ERRORS.NOT_FOUND };
    const draft = course.versioning.draft;
    const assessment = course.versioning.assessments.find((item) => item.id === command.assessmentId);
    if (!draft || draft.id !== command.draftId || !assessment)
      return { ok: false, error: INSTRUCTOR_ERRORS.NOT_FOUND };
    if (course.revision !== command.expectedRevision) return { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
    if (!command.confirmed) return { ok: false, error: QUESTION_ERRORS.CONFIRM };
    const id = command.kind === QUESTION_ACTIONS.PIN ? command.toRevisionId : command.revisionId;
    const entry = resolveQuestionRevision(model, id);
    if (
      !entry ||
      entry.question.courseSlug !== course.course.slug ||
      !canReadQuestion(model, actor.persona, entry.question, actor.userId)
    )
      return { ok: false, error: INSTRUCTOR_ERRORS.NOT_FOUND };
    let selected: string[];
    if (command.kind === QUESTION_ACTIONS.REMOVE) {
      if (!assessment.questionRevisionIds.includes(id))
        return { ok: false, error: INSTRUCTOR_ERRORS.NOT_FOUND };
      selected = assessment.questionRevisionIds.filter((revisionId) => revisionId !== id);
    } else {
      const invalid = validateQuestionPayload(entry.revision.payload);
      if (invalid) return { ok: false, error: invalid };
      if (course.course.language && entry.revision.payload.language !== course.course.language)
        return { ok: false, error: QUESTION_ERRORS.LANGUAGE };
      if (
        assessment.questionRevisionIds.some(
          (selectedId) =>
            resolveQuestionRevision(model, selectedId)?.question.id === entry.question.id &&
            (command.kind === QUESTION_ACTIONS.ADD || selectedId !== command.fromRevisionId),
        )
      )
        return { ok: false, error: QUESTION_ERRORS.EXISTS };
      if (command.kind === QUESTION_ACTIONS.ADD) selected = [...assessment.questionRevisionIds, id];
      else {
        const from = resolveQuestionRevision(model, command.fromRevisionId);
        if (
          !from ||
          from.question.id !== entry.question.id ||
          !assessment.questionRevisionIds.includes(from.revision.id) ||
          from.revision.id === id
        )
          return { ok: false, error: INSTRUCTOR_ERRORS.NOT_FOUND };
        selected = assessment.questionRevisionIds.map((selectedId) =>
          selectedId === from.revision.id ? id : selectedId,
        );
      }
    }
    if (actor.outcome !== INSTRUCTOR_OUTCOMES.SUCCESS) return outcomeError();
    // Removing a draft reference must never reopen wording that was already used.
    return {
      ok: true,
      questionId: entry.question.id,
      revisionId: id,
      model: {
        ...model,
        questionBank: model.questionBank.map((question) =>
          question !== entry.question
            ? question
            : {
                ...question,
                revisions: question.revisions.map((revision) =>
                  revision.id === id ? { ...revision, sealed: true } : revision,
                ),
              },
        ),
        courses: model.courses.map((record) =>
          record !== course
            ? record
            : {
                ...record,
                revision: record.revision + 1,
                versioning: {
                  ...record.versioning,
                  assessments: record.versioning.assessments.map((item) =>
                    item !== assessment ? item : { ...item, questionRevisionIds: selected },
                  ),
                },
              },
        ),
      },
    };
  }
  if (command.kind === QUESTION_ACTIONS.CREATE) {
    const bank = command.bankId
      ? model.questionBanks.find(
          (item) => item.id === command.bankId && canWriteQuestionBank(actor.persona, item, actor.userId),
        )
      : undefined;
    const course = model.courses.find(
      (item) => item.course.slug === command.courseSlug && instructorCanReadCourse(actor.persona, item),
    );
    if (
      (command.bankId && !bank) ||
      (!bank && !course) ||
      (command.courseSlug && !course) ||
      (bank && course && bank.scope !== course.scope)
    )
      return { ok: false, error: INSTRUCTOR_ERRORS.NOT_FOUND };
    const existing = model.questionBank.find((item) => item.creationKey === command.creationKey);
    if (existing)
      return existing.courseSlug === (course?.course.slug ?? null) && existing.bankId === bank?.id
        ? { ok: true, model, questionId: existing.id, revisionId: existing.revisions[0]?.id ?? "" }
        : { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
    const payload = questionPayloadOf(command.value);
    const invalid = validateQuestionPayload(payload);
    if (invalid) return { ok: false, error: invalid };
    if (course?.course.language && payload.language !== course.course.language)
      return { ok: false, error: QUESTION_ERRORS.LANGUAGE };
    if (actor.outcome !== INSTRUCTOR_OUTCOMES.SUCCESS) return outcomeError();
    const id = `question-${model.contentNamespace ? `${model.contentNamespace}:` : ""}${model.questionSequence}`;
    const revisionId = `${id}:r1`;
    const question: AuthoredQuestion = {
      id,
      bankId: bank?.id,
      courseSlug: course?.course.slug ?? null,
      creationKey: command.creationKey,
      revision: 1,
      revisions: [
        {
          sealed: false,
          id: revisionId,
          number: 1,
          at: INSTRUCTOR_NOW,
          author: actor.displayName ?? VERSION_AUTHOR,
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
      author: actor.displayName ?? VERSION_AUTHOR,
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
  const course = model.courses.find((item) => item.course.slug === question.courseSlug);
  if (
    question.courseSlug &&
    (!course || (course.course.language && payload.language !== course.course.language))
  )
    return { ok: false, error: QUESTION_ERRORS.LANGUAGE };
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
  const result = applyQuestionTransition(model, command, actor);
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
