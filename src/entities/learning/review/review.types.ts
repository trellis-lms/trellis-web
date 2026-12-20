import type { CARD_KINDS, REVIEW_ACTIONS, REVIEW_RATINGS, REVIEW_STATES } from "./review.constants";

export type ReviewRating = (typeof REVIEW_RATINGS)[keyof typeof REVIEW_RATINGS];
export type ReviewState = (typeof REVIEW_STATES)[keyof typeof REVIEW_STATES];
export type CardKind = (typeof CARD_KINDS)[keyof typeof CARD_KINDS];
export type ReviewAction = (typeof REVIEW_ACTIONS)[keyof typeof REVIEW_ACTIONS];

/** A sentence a word was saved from. A card keeps every one, so the same word is met in several contexts. */
export type ReviewSource = {
  text: string;
  lessonId: string | null;
  cueIndex: number | null;
  startSeconds: number | null;
};

/** What the scheduler owns: it is the only part of a card an answer changes. */
export type CardSchedule = {
  state: ReviewState;
  /** UTC instant. */
  due: string;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  lastReviewedAt: string | null;
  learningStep: number;
  scheduledDays: number;
};

export type ReviewCard = CardSchedule & {
  id: string;
  learnerId: string;
  /** The form the learner saved ("passions"). */
  surface: string;
  /** The base form ("passion"): one card per learner and lemma. */
  lemma: string;
  meaning: string;
  partOfSpeech: string | null;
  /** The spoken language, for the voice and the lemma rule. */
  language: string;
  deckId: string;
  sources: ReviewSource[];
  note: string;
  createdAt: string;
  /** The state a suspended card returns to. */
  resumeState: ReviewState | null;
  /** Buried cards stay out of the queue until this instant (the next study day). */
  buriedUntil: string | null;
  revision: number;
};

export type ReviewLog = {
  /** The client's id for this answer, so a retried request is recorded once. */
  clientReviewId: string;
  learnerId: string;
  cardId: string;
  word: string;
  stateBefore: ReviewState;
  rating: ReviewRating;
  reviewedAt: string;
  elapsedDays: number;
  scheduledDays: number;
  dueAfter: string;
  durationMs: number;
  algorithmVersion: string;
  /** What the card looked like before the answer; what "Undo" puts back. Null for history imported without it. */
  before: CardSchedule | null;
};

export type ReviewAnswerCommand = {
  cardId: string;
  clientReviewId: string;
  rating: ReviewRating;
  expectedRevision: number;
  durationMs: number;
  /** Computed by the scheduler in the session; the backend does this itself later. */
  after: CardSchedule;
};

export type SavedWordInput = {
  surface: string;
  meaning: string;
  language: string;
  deckId: string;
  source: ReviewSource;
  partOfSpeech?: string | null;
};

export type DayReviews = {
  /** `YYYY-MM-DD` of the study day. */
  day: string;
  total: number;
  byRating: Record<ReviewRating, number>;
  minutes: number;
};

export type DayDue = { day: string; count: number };

export type BatchSummary = {
  done: number;
  again: number;
  durationMs: number;
  /** Share of answers on review cards rated good or easy, or null when the batch had none. */
  retention: number | null;
  nextDue: string | null;
  streak: number;
};

/** The two lists a learner's review lives in; the instructor preview store holds them next to the lessons. */
export type ReviewStore = { reviewCards: ReviewCard[]; reviewLogs: ReviewLog[] };
