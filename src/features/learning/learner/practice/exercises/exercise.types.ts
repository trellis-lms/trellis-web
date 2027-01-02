import type {
  CheckAnswer,
  ExerciseItem,
  ExerciseKind,
  ExerciseResult,
  ExerciseSentence,
} from "@/entities/learning/videoPractice/videoPractice.types";

/** Where the sentence is heard: the video on its own page, the browser's voice in a review session. */
export type SentenceAudio = { play: (plays: number) => void; rate: number };

/** The one contract every kind of exercise is shown with. Remount per sentence (a `key`) to start over. */
export type ExerciseProps<K extends ExerciseKind = ExerciseKind> = {
  item: Extract<ExerciseItem, { kind: K }>;
  sentence: ExerciseSentence;
  audio: SentenceAudio;
  onResult: (result: ExerciseResult) => void;
  /** Marks a typed answer on the server; only the typed kinds use it. */
  check: CheckAnswer;
  /** A typed answer the server had already stored, so there is no marking to show. */
  onRecorded?: () => void;
  /** Counted once: the first answer is final and the answer is not shown before it. */
  isOneShot?: boolean;
  /** The screen already says what to do. */
  isHintHidden?: boolean;
  showReadings?: boolean;
  /** Key of this sentence's take in the visit's recording cache. */
  recordingKey?: string | undefined;
};
