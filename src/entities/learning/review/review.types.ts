import type { SelfStudyRun } from "@/entities/learning/selfStudy/selfStudy.types";
import type { ExerciseAttempt, SentenceRef } from "../videoPractice/videoPractice.types";
import type { ReadingPiece } from "../videoStudy/videoStudy.types";
import type {
  CARD_KINDS,
  DECK_KINDS,
  REVIEW_ACTIONS,
  REVIEW_CARD_TYPES,
  REVIEW_RATINGS,
  REVIEW_STATES,
  STATE_BUCKETS,
  TOPIC_SORTS,
  WORD_SORTS,
} from "./review.constants";
import type { NO_TOPIC, TOPIC_CHOICES, WORD_TOPICS } from "./review.topics.constants";

export type ReviewRating = (typeof REVIEW_RATINGS)[keyof typeof REVIEW_RATINGS];
export type ReviewState = (typeof REVIEW_STATES)[keyof typeof REVIEW_STATES];
export type CardKind = (typeof CARD_KINDS)[keyof typeof CARD_KINDS];
export type ReviewCardType = (typeof REVIEW_CARD_TYPES)[keyof typeof REVIEW_CARD_TYPES];
export type ReviewAction = (typeof REVIEW_ACTIONS)[keyof typeof REVIEW_ACTIONS];
export type StateBucket = (typeof STATE_BUCKETS)[keyof typeof STATE_BUCKETS];
export type DeckKind = (typeof DECK_KINDS)[keyof typeof DECK_KINDS];
export type WordTopic = (typeof WORD_TOPICS)[keyof typeof WORD_TOPICS];
export type TopicChoice = (typeof TOPIC_CHOICES)[keyof typeof TOPIC_CHOICES];
export type TopicFilter = WordTopic | typeof NO_TOPIC;
export type WordSort = (typeof WORD_SORTS)[keyof typeof WORD_SORTS];

/**
 * A sentence a word was saved from. A card keeps every one, so the same word is met in several contexts.
 */
export type ReviewSource = {
  text: string;
  lessonId: string | null;
  cueIndex: number | null;
  startSeconds: number | null;
  /** The learner's own video the sentence was met in; set on the backend's cards. */
  video?: { videoId: string; transcriptId: string | null; sourceId: string };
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

/** The title is copied, so the card still names its video after the learner removes it from the library. */
export type CardSentence = SentenceRef & {
  videoTitle: string;
  /** The stored transcript the sentence was read in; null for the samples and uploads. */
  transcriptId: string | null;
  /** False when the transcript is a translation, so the video's sound is not this sentence. */
  isSpokenInVideo: boolean;
  /** How the sentence is read, piece by piece, copied from its line; absent or empty when unknown. */
  readingPieces?: readonly ReadingPiece[];
};

export type ReviewCard = CardSchedule & {
  id: string;
  learnerId: string;
  cardType: ReviewCardType;
  /** Where a sentence card comes from; null on a word card. */
  sentence: CardSentence | null;
  /** How it is said, one reading per word; empty when nobody knows. */
  pronunciation: string[];
  /** The form the learner saved ("passions"). */
  surface: string;
  /** The base form ("passion"): one card per learner and lemma. */
  lemma: string;
  meaning: string;
  partOfSpeech: string | null;
  /** The spoken language, for the voice and the lemma rule. */
  language: string;
  /** What the word is about; null on a sentence and on a word that is not sorted yet. */
  topic: WordTopic | null;
  topicChoice: TopicChoice;
  /** The likeliest topics of a word that was not clear enough to sort by itself, best first. */
  topicSuggestions: WordTopic[];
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
  /** Kept on the answer, so today's count holds after the card is deleted. */
  cardType?: ReviewCard["cardType"];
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
  /** When the answer was taken back; it stays as history and no count includes it. */
  undoneAt?: string | null;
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
  pronunciation?: readonly string[];
};

export type DayReviews = {
  /** `YYYY-MM-DD` of the study day. */
  day: string;
  total: number;
  byRating: Record<ReviewRating, number>;
  minutes: number;
};

export type DayDue = { day: string; count: number };

/** One study day of the calendar. `due` is null on a day already past. */
export type CalendarDay = DayReviews & { due: number | null };

/** An answer in the list of one day. `cardId` is null once the card is deleted. */
export type DayAnswer = {
  id: string;
  cardId: string | null;
  word: string;
  rating: ReviewRating;
  reviewedAt: string;
};

export type BatchSummary = {
  done: number;
  again: number;
  durationMs: number;
  /** Share of answers on review cards rated good or easy, or null when the batch had none. */
  retention: number | null;
  nextDue: string | null;
  streak: number;
};

/** What a learner's review is made of; the instructor preview store holds it next to the lessons. */
export type ReviewStore = {
  reviewCards: ReviewCard[];
  reviewLogs: ReviewLog[];
  /** Append-only: mastery is always computed from it, never stored. */
  exerciseAttempts: ExerciseAttempt[];
  sentenceCardSettings: SentenceCardSettings[];
  /** Practice of a student's own sets: it keeps the study streak too. */
  selfStudyRuns: SelfStudyRun[];
};

export type SentenceCardSettings = {
  learnerId: string;
  /** A missed sentence becomes a card by itself; one the learner saves always does. */
  automatic: boolean;
  newPerDay: number;
  /** Minutes of study the learner aims for each day; absent until they choose one. */
  dailyGoalMinutes?: number;
};

/** Where a card comes from, with what is waiting in it. `title` is null for the learner's own deck (the page names it). */
export type ReviewDeck = {
  id: string;
  kind: DeckKind;
  title: string | null;
  due: number;
  fresh: number;
  total: number;
};

export type WordFilter = {
  query: string;
  /** A card state, or empty for every state. */
  state: ReviewState | "";
  /** Words, sentences, or both when empty. */
  cardType: ReviewCardType | "";
  deckId: string;
  /** One topic, the words without one, or empty for every card. */
  topic: TopicFilter | "";
  /** A language code, or empty for every language. */
  language: string;
  forgetfulOnly: boolean;
  sort: WordSort;
};

/** One topic with the learner's words in it. */
export type TopicSort = (typeof TOPIC_SORTS)[keyof typeof TOPIC_SORTS];
export type TopicGroup = {
  topic: WordTopic;
  /** Its words; on the backend only the count comes, and `words` is empty. */
  words: ReviewCard[];
  count?: number;
  /** How many a review of this topic would ask today, within the day limits. */
  today: number;
  /** How many are remembered for a long time already. */
  known: number;
  /** When its newest word was saved. */
  latestAt: string;
  languages: string[];
};

/** What the learner may change on a card by hand. */
export type CardEdit = { meaning: string; note: string };

/** The home's numbers in one place, so every block reads the same moment. */
export type ReviewOverview = {
  due: number;
  fresh: number;
  minutes: number;
  /** Null when it could not be read. */
  streak: number | null;
  retention: number | null;
  buckets: Record<StateBucket, number>;
  total: number;
  nextDue: string | null;
};
