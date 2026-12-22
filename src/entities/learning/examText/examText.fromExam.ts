import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { scorePoints } from "@/entities/learning/assessment/scoring";
import { QUESTION_KINDS as K } from "@/entities/learning/studio/studio.constants";
import type { QuestionPayload } from "@/entities/learning/assessment/question.types";
import { EXAM_CHOICE_LETTERS, EXAM_QUESTION_TYPES as Q } from "./examText.constants";
import { formatQuestion } from "./examText.edits";
import type { ExamKeywordLocale, ExamQuestion } from "./examText.types";

/** The exam text an existing paper reads as, and how many of its questions the text cannot hold. */
export type ExamAsText = { text: string; skipped: number };

function typeOf(payload: QuestionPayload) {
  switch (payload.kind) {
    case K.SINGLE_CHOICE:
    case K.TRUE_FALSE:
      return Q.SINGLE;
    case K.MULTI_CHOICE:
      return Q.MULTIPLE;
    case K.SHORT_ANSWER:
      return Q.FILL_BLANK;
    case K.ESSAY:
      return Q.ESSAY;
    default:
      return null;
  }
}

/**
 * Writes a saved paper back as exam text, so a teacher revises it in the same editor it was
 * written in. Matching and ordering questions have no text form yet: they are counted, not
 * dropped silently, so the editor can say what the new version would leave out.
 */
export function examRevisionToText(
  model: InstructorModel,
  questionRevisionIds: readonly string[],
  pointUnits: Readonly<Record<string, number>>,
  keywords: ExamKeywordLocale,
): ExamAsText {
  const blocks: string[] = [];
  let skipped = 0;
  for (const id of questionRevisionIds) {
    const payload = resolveQuestionRevision(model, id)?.revision.payload;
    const type = payload ? typeOf(payload) : null;
    if (!payload || !type || payload.options.length > EXAM_CHOICE_LETTERS.length) {
      skipped += 1;
      continue;
    }
    const correct = new Set(payload.correctOptionIds ?? [payload.correctOptionId]);
    const hasOptions = type !== Q.FILL_BLANK && type !== Q.ESSAY;
    const question: ExamQuestion = {
      key: id,
      index: blocks.length,
      number: blocks.length + 1,
      points: scorePoints(pointUnits[id] ?? 0),
      prompt: payload.prompt,
      type,
      choiceKind: hasOptions ? "letter" : null,
      choices: !hasOptions
        ? []
        : payload.options.map((option, i) => ({
            letter: EXAM_CHOICE_LETTERS[i] ?? "",
            text: option.text,
            isCorrect: correct.has(option.id),
          })),
      answer: type === Q.FILL_BLANK ? (payload.acceptedAnswers[0] ?? "") : null,
      explanation: payload.rationale.trim() ? payload.rationale : null,
      keywords,
      sectionIndex: 0,
      startLine: 0,
      endLine: 0,
      issues: [],
    };
    blocks.push(formatQuestion(question).join("\n"));
  }
  return { text: blocks.join("\n\n"), skipped };
}
