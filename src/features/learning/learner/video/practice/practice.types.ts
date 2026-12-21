import type {
  ExerciseKind,
  ExerciseOutcome,
  PracticeSetItem,
} from "@/entities/learning/videoPractice/videoPractice.types";

/** The practice tab's other choice beside the kinds of exercise: the lesson of saved sentences. */
export const SAVED_SENTENCES = "saved";
export type PracticeChoice = ExerciseKind | typeof SAVED_SENTENCES;

/**
 * One go at "practise what you have not got". The items are fixed when it starts, so answering a
 * sentence does not reshuffle the ones still to come.
 */
export type PracticeRound = {
  items: readonly PracticeSetItem[];
  position: number;
  /** What each answered item came to, by its position; a skipped one is absent. */
  outcomes: Readonly<Record<number, ExerciseOutcome>>;
};
