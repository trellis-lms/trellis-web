import type { ExerciseKind } from "../videoPractice/videoPractice.types";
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
  attemptId: string | null;
  setId: string | null;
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

export type MistakeSentence = {
  text: string;
  translation: string;
  videoId: string;
  videoTitle: string;
  language: string;
  transcriptId: string | null;
  startMs: number;
  endMs: number;
};

type MistakeBase = {
  id: string;
  state: MistakeState;
  misses: number;
  lastMissedAt: string;
  fixedAt: string | null;
  /** Latest miss first. */
  origins: readonly MistakeOrigin[];
  /** What the student gave at the last miss; null when unknown or not to be shown. */
  answer: MistakeAnswer | null;
};

export type QuestionMistake = MistakeBase & {
  source: "exam" | "ownSet";
  question: MistakeQuestion;
  /** Own sets only: the set and its question id, which practice of the set is recorded against. */
  setId: string | null;
  questionId: string | null;
};

export type SentenceMistake = MistakeBase & {
  source: "video";
  sentence: MistakeSentence;
  /** The exercise kind last missed. */
  kind: ExerciseKind;
};

export type Mistake = QuestionMistake | SentenceMistake;

export type MistakeGroup = { origin: MistakeOrigin; entries: Mistake[] };

/** "" means not narrowed. */
export type MistakeScope = { source: MistakeSource | ""; origin: string };

export type MistakeListQuery = MistakeScope & {
  state: MistakeState | "";
  q: string;
  sort: MistakeSort;
  page: number;
  size: number;
};

export type MistakePage = {
  items: Mistake[];
  page: number;
  size: number;
  total: number;
  /** Counted whatever the state filter says. */
  open: number;
  fixed: number;
};

export type MistakeSummary = {
  bySource: Record<MistakeSource, { open: number; fixed: number }>;
  kinds: { kind: MistakeQuestionKind | ExerciseKind; misses: number }[];
  recentlyFixed: Mistake[];
  /** Exams whose answers are not open yet. */
  hiddenExams: number;
  /** Wrong questions of a kind the notebook cannot ask again (matching, ordering). */
  resultOnly: number;
};
