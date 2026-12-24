import type { ExerciseKind, PracticeSentence } from "../videoPractice/videoPractice.types";
import type {
  MISTAKE_QUESTION_KINDS,
  MISTAKE_SORTS,
  MISTAKE_SOURCES,
  MISTAKE_STATES,
} from "./mistakes.constants";

export type MistakeSource = (typeof MISTAKE_SOURCES)[keyof typeof MISTAKE_SOURCES];
export type MistakeState = (typeof MISTAKE_STATES)[keyof typeof MISTAKE_STATES];
export type MistakeSort = (typeof MISTAKE_SORTS)[keyof typeof MISTAKE_SORTS];
export type MistakeQuestionKind = (typeof MISTAKE_QUESTION_KINDS)[keyof typeof MISTAKE_QUESTION_KINDS];

/** Where the place a question was missed can be opened again. */
export type MistakeTarget =
  | { kind: "exam"; attemptId: string }
  | { kind: "video"; videoId: string; track: string; transcriptId: string | null }
  | { kind: "ownSet"; setId: string };

export type MistakeOrigin = {
  /** `${source}:${roundId|videoId|setId}` */
  key: string;
  source: MistakeSource;
  title: string;
  /** Class name, or the set's subject; "" when there is none. */
  note: string;
  isFormerClass: boolean;
  /** When it was missed there last. */
  at: string;
  target: MistakeTarget;
};

export type MistakeAnswer =
  { kind: "options"; optionIds: readonly string[] } | { kind: "text"; text: string };

export type MistakeOption = { id: string; text: string; isCorrect: boolean };

export type MistakeQuestion = {
  kind: MistakeQuestionKind;
  prompt: string;
  options: readonly MistakeOption[];
  accepted: readonly string[];
  explanation: string | null;
};

type MistakeBase = {
  id: string;
  state: MistakeState;
  misses: number;
  lastMissedAt: string;
  fixedAt: string | null;
  /** Latest miss first. */
  origins: readonly [MistakeOrigin, ...MistakeOrigin[]];
  /** What the student gave at the last miss; null when unknown. */
  answer: MistakeAnswer | null;
};

export type QuestionMistake = MistakeBase & {
  source: "exam" | "ownSet";
  question: MistakeQuestion;
  /** Question revision id, or own-set question id. */
  questionId: string;
  /** Round id of `origins[0]`, or set id. */
  contextId: string;
};

export type SentenceMistake = MistakeBase & {
  source: "video";
  sentence: PracticeSentence;
  /** The exercise kind last missed. */
  kind: ExerciseKind;
};

export type Mistake = QuestionMistake | SentenceMistake;

export type MistakeNotebook = {
  entries: Mistake[];
  /** Questions that may be wrong but whose key the release keeps hidden. */
  withheld: number;
  /** Wrong questions of a kind the notebook cannot ask again (matching, ordering). */
  resultOnly: number;
};

export type MistakeFilter = {
  source: MistakeSource | "";
  origin: string;
  state: MistakeState | "";
  query: string;
};

export type MistakeGroup = { origin: MistakeOrigin; entries: Mistake[] };

/** One answer given again from the notebook, graded by the store. */
export type MistakeRetry = {
  id: string;
  learnerId: string;
  /** Round id, or own-set id. */
  roundId: string;
  /** Question revision id, or own-set question id. */
  revisionId: string;
  isRight: boolean;
  answer: MistakeAnswer | null;
  at: string;
};

export type MistakeRetryCommand = {
  clientRetryId: string;
  roundId: string;
  revisionId: string;
  answer: MistakeAnswer | null;
};
