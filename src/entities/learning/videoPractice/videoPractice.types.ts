import type { components } from "@/shared/api/generated/openapi";
import type { SelfRating } from "../videoStudy/videoStudy.constants";
import type { ClozePart, ReadingPiece } from "../videoStudy/videoStudy.types";
import type {
  EXERCISE_CONTEXTS,
  EXERCISE_KINDS,
  EXERCISE_NEEDS,
  EXERCISE_OUTCOMES,
  MASTERY,
  PRACTICE_REASONS,
} from "./videoPractice.constants";

export type ExerciseKind = (typeof EXERCISE_KINDS)[keyof typeof EXERCISE_KINDS];
export type ExerciseNeed = (typeof EXERCISE_NEEDS)[keyof typeof EXERCISE_NEEDS];
export type ExerciseOutcome = (typeof EXERCISE_OUTCOMES)[keyof typeof EXERCISE_OUTCOMES];
export type ExerciseContext = (typeof EXERCISE_CONTEXTS)[keyof typeof EXERCISE_CONTEXTS];
export type Mastery = (typeof MASTERY)[keyof typeof MASTERY];
export type PracticeReason = (typeof PRACTICE_REASONS)[keyof typeof PRACTICE_REASONS];

/** One line of one version of a video's transcript. */
export type SentenceRef = {
  videoId: string;
  transcriptRevision: number;
  cueIndex: number;
  startMs: number;
  endMs: number;
  /** The normalized text, so a line keeps its history when a new transcript only moves its times. */
  textKey: string;
};

/** What an exercise is built from. */
export type ExerciseSentence = {
  text: string;
  startMs: number;
  endMs: number;
  language: string;
  /** Required, so that a copy of a sentence cannot lose them unnoticed. */
  pieces: readonly ReadingPiece[] | undefined;
};

export type ExerciseItem =
  | { kind: "listenRepeat"; pauseMs: number }
  | { kind: "shadowing" }
  | { kind: "dictation"; language: string }
  | { kind: "cloze"; parts: ClozePart[]; language: string };

/** The server's marking of one typed answer. */
export type ExerciseGrading = components["schemas"]["PracticeGradingView"];

type TypedBlank = components["schemas"]["TypedBlankRequest"];

/** What the learner typed, as it is sent to be checked. */
export type TypedAnswer =
  { kind: "dictation"; typed: string } | { kind: "cloze"; blanks: readonly TypedBlank[] };

/** One try of a check; a resend of the same answer carries the same key. */
export type CheckRequest = { signal: AbortSignal; idempotencyKey: string };

/** Resolves to null when this try was already stored, so the server has no marking to repeat. */
export type CheckAnswer = (answer: TypedAnswer, request: CheckRequest) => Promise<ExerciseGrading | null>;

export type ExerciseResult = {
  kind: ExerciseKind;
  /** 0–100, or null for a self-rated kind. */
  score: number | null;
  selfRating: SelfRating | null;
  typed: readonly string[];
  correctCount: number;
  totalCount: number;
  outcome: ExerciseOutcome;
};

export type ExerciseAttempt = {
  /** The client's id, so a retried request records once. */
  id: string;
  learnerId: string;
  sentenceRef: SentenceRef;
  /** The line as it was asked, so it can be asked again after the transcript changed. */
  sentence: Pick<
    PracticeSentence,
    "text" | "language" | "pieces" | "translation" | "videoTitle" | "transcriptId" | "isSpokenInVideo"
  >;
  kind: ExerciseKind;
  context: ExerciseContext;
  score: number | null;
  selfRating: SelfRating | null;
  /** Typed text for dictation and cloze; null otherwise. Never audio. */
  answer: string | null;
  outcome: ExerciseOutcome;
  /** UTC instant. */
  at: string;
};

/** A sentence as the video page knows it: enough to record an attempt and to make its card. */
export type PracticeSentence = ExerciseSentence & {
  ref: SentenceRef;
  videoTitle: string;
  transcriptId: string | null;
  /** False when the transcript is a translation, so the video's sound is not this sentence. */
  isSpokenInVideo: boolean;
  translation: string;
};

export type RecordAttemptCommand = {
  id: string;
  sentence: PracticeSentence;
  context: ExerciseContext;
  result: ExerciseResult;
};

export type PracticeSetItem = {
  index: number;
  reason: PracticeReason;
  /** When the learner last missed it, for the "missed" reason. */
  missedAt: string | null;
  kind: ExerciseKind;
  blanks: number;
};
