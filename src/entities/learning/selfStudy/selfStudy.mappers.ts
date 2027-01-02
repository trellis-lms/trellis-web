import type { QuestionAnswer } from "../examText/examText.games";
import { EXAM_QUESTION_TYPES } from "@/entities/learning/examText/examText.constants";
import type { ExamQuestion } from "@/entities/learning/examText/examText.types";
import { parseExamText } from "@/entities/learning/examText/examText.parser";
import { QUESTION_STATES } from "./selfStudy.constants";
import { contentOf, identifyContents, identifyQuestions } from "./selfStudy.questions";
import type {
  PracticeProgress,
  PracticeSetBody,
  PracticeSetView,
  PracticeReply,
  SelfStudyProgress,
} from "./selfStudy.types";

/** In the exam text format a true/false question is a group of statements. */
const WIRE_KINDS: Record<
  NonNullable<ExamQuestion["type"]>,
  NonNullable<PracticeSetBody["questions"][number]["kind"]>
> = {
  [EXAM_QUESTION_TYPES.SINGLE]: "SINGLE",
  [EXAM_QUESTION_TYPES.MULTIPLE]: "MULTIPLE",
  [EXAM_QUESTION_TYPES.TRUE_FALSE]: "STATEMENTS",
  [EXAM_QUESTION_TYPES.FILL_BLANK]: "FILL_BLANK",
  [EXAM_QUESTION_TYPES.ESSAY]: "ESSAY",
};

/** The server gives each content its id, so only the contents go up, in the order of the text. */
export function toPracticeSetBody(
  title: string,
  subject: string,
  text: string,
  previous: PracticeSetView["questions"] = [],
): PracticeSetBody {
  const questions = parseExamText(text).questions;
  const identified = identifyContents(questions.map(contentOf), previous, String);
  return {
    title,
    subject,
    text,
    // The kind and explanation are what the mistakes notebook shows a question with.
    questions: questions.map((question, index) => ({
      content: identified[index]?.content ?? contentOf(question),
      kind: question.type ? WIRE_KINDS[question.type] : undefined,
      explanation: question.explanation ?? undefined,
    })),
  };
}

/** The text being edited, with the saved id of every question left as it was. */
function draftQuestions(draft: readonly ExamQuestion[], set: PracticeSetView | undefined) {
  return identifyQuestions(draft, set?.questions ?? [], (index) => `unsaved-${index}`);
}

/**
 * The saved progress, read against the questions as they are now in the editor: an unsaved or edited
 * question has no practice yet, so it reads as not practised. The server names ids only; the prompts
 * come from the text.
 */
export function toSelfStudyProgress(
  progress: PracticeProgress | undefined,
  draft: readonly ExamQuestion[],
  set: PracticeSetView | undefined,
): SelfStudyProgress {
  const asked = draftQuestions(draft, set);
  const states = new Map(progress?.questions.map((item) => [item.id, item.state]));
  const prompts = new Map(asked.map((item) => [item.id, item.prompt]));
  const questions = asked.map(({ id, prompt }) => ({
    id,
    prompt,
    state: states.get(id) ?? QUESTION_STATES.NEW,
  }));
  return {
    best: progress?.best ?? null,
    lastChange: progress?.lastChange ?? null,
    mastered: questions.filter((item) => item.state === QUESTION_STATES.KNOWN).length,
    total: questions.length,
    questions,
    weak: (progress?.weak ?? []).flatMap(({ id, misses }) => {
      const prompt = prompts.get(id);
      return prompt === undefined ? [] : [{ id, prompt, misses }];
    }),
  };
}

/**
 * The saved id of a parsed question. A question edited since the last save has none, and starts over
 * when it is saved.
 */
export function savedQuestionId(
  key: string,
  draft: readonly ExamQuestion[],
  set: PracticeSetView,
): string | undefined {
  const id = draftQuestions(draft, set)[draft.findIndex((question) => question.key === key)]?.id;
  return set.questions.some((question) => question.id === id) ? id : undefined;
}

/** What a game reports by parsed question key, as replies to saved questions. */
export function toRunAnswers(
  answers: readonly QuestionAnswer[],
  draft: readonly ExamQuestion[],
  set: PracticeSetView,
): PracticeReply[] {
  return answers.flatMap(({ key, ...reply }) => {
    const questionId = savedQuestionId(key, draft, set);
    return questionId ? [{ questionId, ...reply }] : [];
  });
}
