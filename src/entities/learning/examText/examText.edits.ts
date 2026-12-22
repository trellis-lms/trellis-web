import {
  EXAM_CHOICE_INDENT,
  EXAM_CHOICE_LETTERS,
  EXAM_CORRECT_MARK,
  EXAM_DEFAULT_POINTS,
  EXAM_KEYWORD_SETS,
  EXAM_POINT_DECIMALS,
  EXAM_QUESTION_TYPES as Q,
  EXAM_STATEMENT_LETTERS,
} from "./examText.constants";
import { parseExamText, roundPoints } from "./examText.parser";
import type { ExamChoice, ExamDraft, ExamQuestion, ExamQuestionType } from "./examText.types";

/*
 * Every edit made on a question card is a text edit: the card builds the question again, it is
 * written back over the lines it came from, and the text is parsed again. The text stays the only
 * source of truth, so the two panes can never disagree.
 */

const lines = (source: string) => source.split(/\r?\n/);
const mark = (isCorrect: boolean) => (isCorrect ? EXAM_CORRECT_MARK : "");

export function formatQuestion(question: ExamQuestion, number = question.number): string[] {
  const words = EXAM_KEYWORD_SETS[question.keywords];
  const points = question.points === EXAM_DEFAULT_POINTS ? "" : ` [${question.points}]`;
  const [first = "", ...rest] = question.prompt.split("\n");
  const out = [`${words.question} ${number}${points}. ${first}`.trimEnd(), ...rest];
  if (question.type === Q.ESSAY) out.push(words.essay);
  else if (question.type === Q.FILL_BLANK) out.push(`${words.answer}: ${question.answer ?? ""}`.trimEnd());
  else
    for (const choice of question.choices)
      out.push(
        question.choiceKind === "statement"
          ? `${EXAM_CHOICE_INDENT}${mark(choice.isCorrect)}${choice.letter}) ${choice.text}`
          : `${EXAM_CHOICE_INDENT}${mark(choice.isCorrect)}${choice.letter}. ${choice.text}`,
      );
  if (question.explanation !== null) {
    const [head = "", ...more] = question.explanation.split("\n");
    out.push(`${words.explanation}: ${head}`.trimEnd(), ...more);
  }
  return out;
}

function splice(source: string, start: number, end: number, replacement: string[]): string {
  const all = lines(source);
  all.splice(start, end - start + 1, ...replacement);
  return all.join("\n");
}

export function replaceQuestion(source: string, question: ExamQuestion): string {
  return splice(source, question.startLine, question.endLine, formatQuestion(question));
}

/** Numbers every question 1..n in text order; structural edits call it so numbers never drift. */
export function renumberQuestions(source: string): string {
  const draft = parseExamText(source);
  const all = lines(source);
  for (const question of draft.questions) {
    const line = all[question.startLine] ?? "";
    all[question.startLine] = line.replace(
      /(\S+\s*)(\d+)/u,
      (_, head: string) => `${head}${question.index + 1}`,
    );
  }
  return all.join("\n");
}

export function removeQuestion(source: string, question: ExamQuestion): string {
  const all = lines(source);
  const trailingBlank = all[question.endLine + 1]?.trim() === "" ? 1 : 0;
  all.splice(question.startLine, question.endLine - question.startLine + 1 + trailingBlank);
  return renumberQuestions(all.join("\n"));
}

export function duplicateQuestion(source: string, question: ExamQuestion): string {
  const all = lines(source);
  all.splice(question.endLine + 1, 0, ...formatQuestion(question));
  return renumberQuestions(all.join("\n"));
}

/** Swaps a question with its neighbour inside the same section; across a section it does nothing. */
export function moveQuestion(source: string, draft: ExamDraft, question: ExamQuestion, step: -1 | 1): string {
  const other = draft.questions[question.index + step];
  if (!other || other.sectionIndex !== question.sectionIndex) return source;
  const [upper, lower] = step < 0 ? [other, question] : [question, other];
  const all = lines(source);
  const upperBlock = all.slice(upper.startLine, upper.endLine + 1);
  const between = all.slice(upper.endLine + 1, lower.startLine);
  const lowerBlock = all.slice(lower.startLine, lower.endLine + 1);
  all.splice(upper.startLine, lower.endLine - upper.startLine + 1, ...lowerBlock, ...between, ...upperBlock);
  return renumberQuestions(all.join("\n"));
}

/** Inserts whole questions after a question (or at the end) and renumbers. */
export function insertQuestions(
  source: string,
  questions: ExamQuestion[],
  after: ExamQuestion | null,
): string {
  const all = source.trim() ? lines(source) : [];
  const at = after ? after.endLine + 1 : all.length;
  all.splice(at, 0, ...questions.flatMap((question) => formatQuestion(question)));
  return renumberQuestions(all.join("\n"));
}

/** Inserts raw text at a character offset, on lines of its own. */
export function insertText(source: string, offset: number, text: string): string {
  const before = source.slice(0, offset);
  const after = source.slice(offset);
  const lead = before && !before.endsWith("\n") ? "\n" : "";
  const tail = after && !after.startsWith("\n") ? "\n" : "";
  return renumberQuestions(`${before}${lead}${text}${tail}${after}`);
}

export function setQuestionPoints(source: string, draft: ExamDraft, points: Map<string, number>): string {
  let next = source;
  // Bottom-up, so rewriting one question never shifts the lines of the ones still to come.
  for (const question of [...draft.questions].reverse()) {
    const value = points.get(question.key);
    if (value !== undefined) next = replaceQuestion(next, { ...question, points: value });
  }
  return next;
}

export const POINT_SPLITS = ["perQuestion", "perSection"] as const;
export type PointSplit = (typeof POINT_SPLITS)[number];

/** Spreads a total evenly; the last question takes the rounding remainder so the sum is exact. */
export function splitPoints(draft: ExamDraft, total: number, split: PointSplit): Map<string, number> {
  const result = new Map<string, number>();
  const spread = (questions: ExamQuestion[], amount: number) => {
    if (!questions.length) return;
    const each =
      Math.floor((amount / questions.length) * 10 ** EXAM_POINT_DECIMALS) / 10 ** EXAM_POINT_DECIMALS;
    questions.forEach((question, index) =>
      result.set(
        question.key,
        index === questions.length - 1 ? roundPoints(amount - each * (questions.length - 1)) : each,
      ),
    );
  };
  if (split === POINT_SPLITS[0]) spread(draft.questions, total);
  else {
    const filled = draft.sections.filter((section) => section.questions.length);
    filled.forEach((section, index) =>
      spread(
        section.questions,
        index === filled.length - 1
          ? roundPoints(total - roundPoints(total / filled.length) * (filled.length - 1))
          : roundPoints(total / filled.length),
      ),
    );
  }
  return result;
}

/**
 * Marks or unmarks one choice. Marking a second one turns a single-answer question into a
 * multiple-answer one: the type follows the marks, so the text never needs a type keyword.
 */
export function toggleChoice(question: ExamQuestion, letter: string): ExamQuestion {
  return {
    ...question,
    choices: question.choices.map((choice) =>
      choice.letter === letter ? { ...choice, isCorrect: !choice.isCorrect } : choice,
    ),
  };
}

export function setStatement(question: ExamQuestion, letter: string, isTrue: boolean): ExamQuestion {
  return {
    ...question,
    choices: question.choices.map((choice) =>
      choice.letter === letter ? { ...choice, isCorrect: isTrue } : choice,
    ),
  };
}

const relabel = (choices: ExamChoice[], letters: readonly string[]) =>
  choices.map((choice, index) => ({ ...choice, letter: letters[index] ?? choice.letter }));

/** Converts a question, keeping as much of what the teacher wrote as the new type can hold. */
export function changeQuestionType(question: ExamQuestion, type: ExamQuestionType): ExamQuestion {
  const fromBlank = question.type === Q.FILL_BLANK || !question.choices.length;
  const seed: ExamChoice[] = fromBlank
    ? [
        { letter: "", text: question.answer ?? "", isCorrect: true },
        { letter: "", text: "", isCorrect: false },
      ]
    : question.choices;
  if (type === Q.ESSAY) return { ...question, type, choiceKind: null, choices: [], answer: null };
  if (type === Q.FILL_BLANK)
    return {
      ...question,
      type,
      choiceKind: null,
      choices: [],
      answer: question.answer ?? seed.find((choice) => choice.isCorrect)?.text ?? "",
    };
  if (type === Q.TRUE_FALSE)
    return {
      ...question,
      type,
      choiceKind: "statement",
      answer: null,
      choices: relabel(seed, EXAM_STATEMENT_LETTERS),
    };
  let seenCorrect = false;
  const choices = relabel(seed, EXAM_CHOICE_LETTERS).map((choice) => {
    if (type !== Q.SINGLE || !choice.isCorrect) return choice;
    const keep = !seenCorrect;
    seenCorrect = true;
    return { ...choice, isCorrect: keep };
  });
  return { ...question, type, choiceKind: "letter", answer: null, choices };
}
