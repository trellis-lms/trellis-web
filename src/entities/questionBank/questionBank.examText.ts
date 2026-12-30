import { examQuestionToPayload } from "@/entities/learning/examText/examText.bank";
import {
  EXAM_CHOICE_LETTERS,
  EXAM_KEYWORD_SETS,
  EXAM_QUESTION_TYPES as Q,
  EXAM_STATEMENT_LETTERS,
} from "@/entities/learning/examText/examText.constants";
import { formatQuestion } from "@/entities/learning/examText/examText.edits";
import { normalizeExamText } from "@/entities/learning/examText/examText.normalize";
import { parseExamText } from "@/entities/learning/examText/examText.parser";
import type { ExamDraft, ExamKeywordLocale, ExamQuestion } from "@/entities/learning/examText/examText.types";
import { QUESTION_KINDS as K } from "@/entities/learning/studio/studio.constants";
import { toPayload, toQuestionRequest } from "./questionBank.mappers";
import type { ExamRequest, ExamRequestItem, ExamView, QuestionView } from "./questionBank.types";

/**
 * The exam editor works on text. A saved question is written as text, and on save each question of
 * the text is matched back to the revision it came from, so an untouched question keeps its identity
 * and only real edits make new revisions.
 */

/** One saved question as the editor writes it; null for the kinds the text format cannot hold. */
export function toExamQuestion(
  view: QuestionView,
  points: number,
  keywords: ExamKeywordLocale,
): ExamQuestion | null {
  const payload = toPayload(view);
  const type = payload.statementGroup
    ? Q.TRUE_FALSE
    : payload.kind === K.SINGLE_CHOICE || payload.kind === K.TRUE_FALSE
      ? Q.SINGLE
      : payload.kind === K.MULTI_CHOICE
        ? Q.MULTIPLE
        : payload.kind === K.SHORT_ANSWER
          ? Q.FILL_BLANK
          : payload.kind === K.ESSAY
            ? Q.ESSAY
            : null;
  if (!type) return null;

  const hasOptions = type !== Q.FILL_BLANK && type !== Q.ESSAY;
  const letters = payload.statementGroup ? EXAM_STATEMENT_LETTERS : EXAM_CHOICE_LETTERS;
  const correct = new Set(payload.correctOptionIds ?? [payload.correctOptionId]);
  return {
    key: view.revisionId,
    index: 0,
    number: 1,
    points,
    prompt: view.prompt,
    type,
    choiceKind: !hasOptions ? null : payload.statementGroup ? "statement" : "letter",
    choices: hasOptions
      ? payload.options.map((option, index) => ({
          letter: letters[index] ?? "",
          text: option.text,
          isCorrect: correct.has(option.id),
        }))
      : [],
    answer: type === Q.FILL_BLANK ? (payload.acceptedAnswers[0] ?? "") : null,
    explanation: payload.rationale.trim() ? payload.rationale : null,
    keywords,
    sectionIndex: 0,
    startLine: 0,
    endLine: 0,
    issues: [],
  };
}

const textOf = (question: ExamQuestion) =>
  formatQuestion({ ...question, number: 1, points: 1, keywords: "vi" }).join("\n");

/** What two questions share when the text says the same thing, however it was spaced. */
function signature(question: ExamQuestion): string {
  // A question saved before text was normalised still reads the same as the one in the editor.
  const source = normalizeExamText(textOf(question));
  const parsed = parseExamText(source).questions[0];
  return parsed ? textOf(parsed) : source;
}

/** A saved question the text format cannot write (matching, ordering); it is placed beside the text. */
export type ExtraQuestion = {
  view: QuestionView;
  points: number;
  /** How many questions of the text come before it; null for after all of them. */
  after: number | null;
  /** Whether it opens the part that follows those questions rather than closing the one before. */
  startsSection: boolean;
};

export type ExamAsSavedText = {
  text: string;
  extras: ExtraQuestion[];
};

export function examToText(exam: ExamView, keywords: ExamKeywordLocale): ExamAsSavedText {
  const words = EXAM_KEYWORD_SETS[keywords];
  const blocks: string[] = [];
  const extras: ExtraQuestion[] = [];
  let number = 0;
  exam.sections.forEach((section, index) => {
    if (section.title || exam.sections.length > 1) {
      const isHeading = parseExamText(section.title).sections.length > 0;
      blocks.push(
        isHeading
          ? section.title
          : `${words.section} ${index + 1}${section.title ? `: ${section.title}` : ""}`,
      );
    }
    const before = number;
    for (const item of section.items) {
      const question = toExamQuestion(item.question, item.points, keywords);
      if (question) blocks.push(formatQuestion(question, ++number).join("\n"));
      else
        extras.push({
          view: item.question,
          points: item.points,
          after: number,
          startsSection: index > 0 && number === before,
        });
    }
  });
  return { text: blocks.join("\n\n"), extras };
}

export type ExamDetails = {
  bankId?: string;
  title: string;
  description?: string;
  subject: string;
  rubricLabel: string;
};

/** Two-character runs, so wording is compared the same way with and without spaces between words. */
function bigrams(value: string): Set<string> {
  const text = normalizeExamText(value).toLowerCase().replace(/\s+/g, " ").trim();
  return new Set(Array.from({ length: Math.max(1, text.length - 1) }, (_, at) => text.slice(at, at + 2)));
}

function likeness(left: string, right: string): number {
  const a = bigrams(left),
    b = bigrams(right);
  const shared = [...a].filter((gram) => b.has(gram)).length;
  return (2 * shared) / (a.size + b.size);
}

/** At least this alike, a question of the text is the saved one reworded rather than a new one. */
const REWORDED_LIKENESS = 0.6;

const choicesOf = (question: ExamQuestion) =>
  question.choices
    .map((choice) => normalizeExamText(choice.text).trim())
    .sort()
    .join("\n");

/** Pairs reworded questions with the saved ones they came from, most alike first, each used once. */
function rewordings(
  questions: readonly ExamQuestion[],
  editable: readonly QuestionView[],
  used: ReadonlySet<string>,
): Map<string, QuestionView> {
  const pairs = questions.flatMap((question) =>
    editable.flatMap((view) => {
      if (used.has(view.id)) return [];
      const saved = toExamQuestion(view, 1, "vi");
      if (!saved) return [];
      const sameChoices = question.choices.length > 0 && choicesOf(question) === choicesOf(saved);
      const score = Math.max(likeness(question.prompt, saved.prompt), sameChoices ? REWORDED_LIKENESS : 0);
      return score >= REWORDED_LIKENESS ? [{ key: question.key, view, score }] : [];
    }),
  );
  const matched = new Map<string, QuestionView>();
  const taken = new Set<string>();
  for (const pair of pairs.sort((a, b) => b.score - a.score)) {
    if (matched.has(pair.key) || taken.has(pair.view.id)) continue;
    matched.set(pair.key, pair.view);
    taken.add(pair.view.id);
  }
  return matched;
}

/** The part an extra question goes into, and after how many of that part's text questions. */
function slotOf(counts: readonly number[], extra: ExtraQuestion): [section: number, at: number] {
  const total = counts.reduce((sum, count) => sum + count, 0);
  const after = Math.min(extra.after ?? total, total);
  let offset = 0;
  for (const [section, count] of counts.entries()) {
    const fits = extra.startsSection ? offset === after && count > 0 : after <= offset + count;
    if (fits) return [section, after - offset];
    offset += count;
  }
  return [counts.length - 1, counts.at(-1) ?? 0];
}

/**
 * The exam to send. A question that reads exactly like a saved one references it; one that is a
 * question of this exam, or one just picked from the bank, reworded or with other choices edits that
 * question; the rest are new questions.
 */
export function toExamRequest(
  draft: ExamDraft,
  details: ExamDetails,
  known: {
    /** Questions an edit revises. */
    editable: readonly QuestionView[];
    /** Referenced when the text says exactly the same. */
    others: readonly QuestionView[];
    /** By question id, the newest version of those saved again since this exam used them. */
    newer?: ReadonlyMap<string, QuestionView>;
  },
  extras: readonly ExtraQuestion[] = [],
): ExamRequest {
  const candidates = [...known.editable, ...known.others].flatMap((view) => {
    const question = toExamQuestion(view, 1, "vi");
    return question ? [{ view, signature: signature(question) }] : [];
  });
  const used = new Set<string>();
  const exact = new Map<string, QuestionView>();
  for (const question of draft.questions) {
    const text = signature(question);
    const match = candidates.find((item) => item.signature === text && !used.has(item.view.id));
    if (!match) continue;
    used.add(match.view.id);
    exact.set(question.key, match.view);
  }

  const reworded = rewordings(
    draft.questions.filter((question) => !exact.has(question.key)),
    known.editable,
    used,
  );

  function itemOf(question: ExamQuestion): ExamRequestItem {
    const same = exact.get(question.key);
    if (same) return { questionRevisionId: same.revisionId, points: question.points };

    const payload = examQuestionToPayload(question, details.subject);
    if (!payload) return { points: question.points };
    const request = toQuestionRequest(payload);
    const edited = reworded.get(question.key);
    if (!edited) return { points: question.points, question: request };
    // Only the newest revision can be revised; an older one stays in the question's history.
    const target = known.newer?.get(edited.id) ?? edited;
    return {
      questionRevisionId: target.revisionId,
      points: question.points,
      // The text says nothing about these, so the question keeps them.
      question: {
        ...request,
        subject: target.subject,
        topic: target.topic,
        difficulty: target.difficulty,
        language: target.language,
      },
    };
  }

  const parts = draft.sections.map((section) => ({
    title: section.title ?? "",
    questions: section.questions,
  }));
  if (!parts.length && extras.length) parts.push({ title: "", questions: [] });
  const counts = parts.map((part) => part.questions.length);
  const slots = extras.map((extra) => ({ extra, slot: slotOf(counts, extra) }));
  const extrasAt = (section: number, at: number) =>
    slots
      .filter(({ slot }) => slot[0] === section && slot[1] === at)
      .map(({ extra }) => ({ questionRevisionId: extra.view.revisionId, points: extra.points }));
  const sections = parts
    .map((part, section) => ({
      title: part.title,
      items: [
        ...extrasAt(section, 0),
        ...part.questions.flatMap((question, at) => [itemOf(question), ...extrasAt(section, at + 1)]),
      ],
    }))
    .filter((section) => section.items.length);
  const hasEssay = draft.questions.some((question) => question.type === Q.ESSAY) || extras.length > 0;
  return {
    bankId: details.bankId,
    title: details.title,
    description: details.description,
    subject: details.subject || undefined,
    essayRubricLabel: hasEssay ? details.rubricLabel : undefined,
    sections,
  };
}
