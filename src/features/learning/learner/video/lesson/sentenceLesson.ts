import { buildCloze } from "@/entities/learning/videoStudy/videoStudy.cloze";
import type { ClozePart } from "@/entities/learning/videoStudy/videoStudy.types";
import type { SavedSentence } from "./savedSentences";

/**
 * A lesson made from the sentences a learner saved: an ordered list of exercises, each built from
 * one sentence. Only fill-in-the-blank exists now; dictation and shadowing of saved sentences fit
 * the same shape as further `kind`s.
 */
export const LESSON_EXERCISE_KINDS = {
  /** One word of the sentence is hidden and typed back after listening. */
  FILL_BLANK: "fillBlank",
} as const;
export type LessonExerciseKind = (typeof LESSON_EXERCISE_KINDS)[keyof typeof LESSON_EXERCISE_KINDS];

/** One word per sentence: a saved sentence is short, and a lesson repeats many of them. */
export const LESSON_BLANKS_PER_SENTENCE = 1;

export type LessonExercise = {
  id: string;
  kind: LessonExerciseKind;
  sentence: SavedSentence;
  parts: ClozePart[];
};

export type SentenceLesson = {
  videoId: string;
  exercises: LessonExercise[];
  /** Saved sentences with no word long enough to hide; they stay saved but are not exercised. */
  skipped: SavedSentence[];
};

export function buildSentenceLesson(videoId: string, sentences: readonly SavedSentence[]): SentenceLesson {
  const exercises: LessonExercise[] = [];
  const skipped: SavedSentence[] = [];
  for (const sentence of [...sentences].sort((left, right) => left.startMs - right.startMs)) {
    const parts = buildCloze(sentence.text, sentence.language, LESSON_BLANKS_PER_SENTENCE);
    if (parts.some((part) => part.kind === "blank")) {
      exercises.push({ id: sentence.id, kind: LESSON_EXERCISE_KINDS.FILL_BLANK, sentence, parts });
    } else {
      skipped.push(sentence);
    }
  }
  return { videoId, exercises, skipped };
}
