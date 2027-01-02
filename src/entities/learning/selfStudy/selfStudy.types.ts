import type { components } from "@/shared/api/generated/openapi";
import type { QUESTION_STATES } from "./selfStudy.constants";

type Schemas = components["schemas"];
export type PracticeSetListItem = Schemas["PracticeSetListItemView"];
export type PracticeSetPage = Schemas["PracticeSetPage"];
export type PracticeSetView = Schemas["PracticeSetView"];
export type PracticeSetBody = Schemas["PracticeSetRequest"];
export type PracticeSummary = Schemas["PracticeSummaryView"];
export type PracticeProgress = Schemas["PracticeProgressView"];
export type PracticeRunBody = Schemas["PracticeRunRequest"];
export type PracticeRun = Schemas["PracticeRunView"];
/** What was answered to one question: the chosen options, the typed text, or the learner's own verdict. */
export type PracticeReply = Schemas["PracticeAnswerRequest"];
export type PracticeCheck = Schemas["PracticeCheckView"];
export type PracticeCheckBody = Schemas["PracticeCheckRequest"];

export type QuestionState = (typeof QUESTION_STATES)[keyof typeof QUESTION_STATES];

/**
 * A set of the sample store, which the mock backend serves. A set of questions a student wrote for
 * themself, in the exam text format. Private: no teacher reads it.
 */
export type SelfStudySet = {
  id: string;
  learnerId: string;
  title: string;
  subject: string;
  text: string;
  /** The stable id of each question as last saved; progress is kept against these. */
  questions: SelfStudyQuestion[];
  version: number;
  createdAt: string;
  updatedAt: string;
};

export type SelfStudyQuestion = { id: string; content: string };

/** How a question went once: turned and known, or missed. */
export type SelfStudyOutcome = Schemas["PracticeOutcomeView"];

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

export type SelfStudyRunCommand = {
  clientRunId: string;
  setId: string;
  score: number | null;
  outcomes: SelfStudyOutcome[];
};
