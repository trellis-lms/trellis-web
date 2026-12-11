import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import { choiceQuestionKind } from "@/entities/learning/assessment/question.validation";
export {
  choiceQuestionKind,
  editableQuestionKind,
  validateQuestionPayload,
} from "@/entities/learning/assessment/question.validation";
import type { AuthoredRevision, QuestionFormValue, QuestionPayload } from "./questionAuthoring.types";
export function questionFormOf(revision: AuthoredRevision): QuestionFormValue {
  const payload = revision.payload;
  return {
    ...structuredClone(payload),
    points: String(payload.points),
    acceptedAnswersText: payload.acceptedAnswers.join("\n"),
    nextOptionNumber: payload.options.length + 1,
  };
}
export function questionPayloadOf(input: QuestionFormValue): QuestionPayload {
  return {
    prompt: input.prompt.trim(),
    ...(input.kind === QUESTION_KINDS.MATCHING && input.matching
      ? { matching: structuredClone(input.matching) }
      : {}),
    ...(input.kind === QUESTION_KINDS.ORDERING && input.ordering
      ? { ordering: structuredClone(input.ordering) }
      : {}),
    contentLanguage: input.contentLanguage,
    passage: input.passage,
    groupId: input.groupId,
    manualGrading: input.manualGrading,
    kind: input.kind,
    points: Number(input.points),
    difficulty: input.difficulty,
    subject: input.subject?.trim(),
    topic: input.topic?.trim(),
    objective: input.objective?.trim(),
    language: input.language,
    skill: input.skill,
    options: choiceQuestionKind(input.kind)
      ? input.options.map((item) => ({ id: item.id, text: item.text.trim() }))
      : [],
    correctOptionId:
      choiceQuestionKind(input.kind) && input.kind !== QUESTION_KINDS.MULTI_CHOICE
        ? input.correctOptionId
        : "",
    ...(input.kind === QUESTION_KINDS.MULTI_CHOICE
      ? { correctOptionIds: [...(input.correctOptionIds ?? [])] }
      : {}),
    acceptedAnswers:
      input.kind === QUESTION_KINDS.SHORT_ANSWER
        ? input.acceptedAnswersText
            .split("\n")
            .map((answer) => answer.trim())
            .filter(Boolean)
        : [],
    rationale: input.rationale.trim(),
  };
}
