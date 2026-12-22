import type { QUESTION_STATES } from "./selfStudy.constants";

export type QuestionState = (typeof QUESTION_STATES)[keyof typeof QUESTION_STATES];

/** A set of questions a student wrote for themself, in the exam text format. Private: no teacher reads it. */
export type SelfStudySet = {
  id: string;
  learnerId: string;
  title: string;
  subject: string;
  text: string;
  /** The stable id of each question as last saved; progress is kept against these. */
  questions: SelfStudyQuestion[];
  createdAt: string;
  updatedAt: string;
};

export type SelfStudyQuestion = { id: string; content: string };

/** How a question went once: turned and known, or missed. */
export type SelfStudyOutcome = { questionId: string; isKnown: boolean };

/** One practice of a set: a race with its score, or cards the student rated. */
export type SelfStudyRun = {
  /** The client's id for this run, so a retried request records it once. */
  id: string;
  learnerId: string;
  setId: string;
  /** Points of a race; null for the games that have no score. */
  score: number | null;
  outcomes: SelfStudyOutcome[];
  at: string;
};

/** A set as the list shows it: how big it is, when it was last practised and the best race. */
export type SelfStudySetListItem = {
  set: SelfStudySet;
  questions: number;
  lastPractisedAt: string | null;
  bestScore: number | null;
};

/** What the student's own practice of one set shows: no points or levels, only their own progress. */
export type SelfStudyProgress = {
  best: number | null;
  /** The latest race against the one before it; null until there are two. */
  lastChange: number | null;
  /** Questions whose latest turn was known, out of the set's questions now. */
  mastered: number;
  total: number;
  /** Every question in the set's order, with where it stands. */
  questions: { id: string; prompt: string; state: QuestionState }[];
  /** Questions still missed on their latest turn, the most missed first. */
  weak: { id: string; prompt: string; misses: number }[];
};

export type SaveSelfStudySetCommand = {
  /** The set being changed; absent for a new one, which then takes `clientSetId` as its id. */
  setId?: string;
  clientSetId: string;
  title: string;
  subject: string;
  text: string;
};

export type SelfStudyRunCommand = {
  clientRunId: string;
  setId: string;
  score: number | null;
  outcomes: SelfStudyOutcome[];
};
