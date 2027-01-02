import type { TypedAnswerResult } from "@/entities/learning/review/review.constants";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import type {
  BatchSummary,
  CardSchedule,
  ReviewCard,
  ReviewRating,
  WordTopic,
} from "@/entities/learning/review/review.types";
import type {
  CheckAnswer,
  ExerciseOutcome,
  ExerciseResult,
} from "@/entities/learning/videoPractice/videoPractice.types";

/** What the session asks: everything, one deck or one topic (of one language), and whether it goes past today's new words. */
export type SessionScope = {
  deckId: string | null;
  topic: WordTopic | null;
  language: string | null;
  extraNew: boolean;
};

/** What the board shows of the card on screen and of the last answer, whoever schedules the cards. */
export type SessionState = {
  serial: number;
  revealed: boolean;
  typed: string;
  typedResult: TypedAnswerResult | null;
  /** How the exercise of a sentence card went; null for a word, and when the answer was only looked at. */
  outcome: ExerciseOutcome | null;
  /** Set while the last answer can still be taken back. */
  last: object | null;
  error: InstructorError | null;
};

/** One review session as the board draws it: the sample store and the backend both give this shape. */
export type SessionModel = {
  state: SessionState;
  card: ReviewCard | undefined;
  previews: Record<ReviewRating, CardSchedule> | null;
  ratings: readonly ReviewRating[];
  done: number;
  total: number;
  empty: boolean;
  summary: BatchSummary | null;
  moreToday: number;
  moreElsewhere: number;
  now: string;
  /** Set when the batch could not be read; already translated. */
  failure: { title: string; description: string; retryLabel: string; onRetry: () => void } | null;
  /** Already translated; for what the backend says that the store never does (a card changed elsewhere). */
  notice: string | null;
  /** True while a batch or an answer is on its way. */
  isBusy: boolean;
  reveal: (typed?: string) => void;
  /** True while a typed answer is being checked. */
  isChecking: boolean;
  /** Marks the typed answer of a sentence card's exercise. */
  checkSentence: CheckAnswer;
  setTyped: (typed: string) => void;
  rate: (rating: ReviewRating) => void;
  answerSentence: (result: ExerciseResult) => void;
  undo: () => void;
  nextBatch: () => void;
};
