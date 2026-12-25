import type { VideoProgress } from "@/entities/instructor/videoLessons/videoLessons.types";
import {
  PRACTICE_SELF_RATINGS,
  SELF_RATINGS,
  type SelfRating,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import type { ExerciseResult } from "@/entities/learning/videoPractice/videoPractice.types";
import { randomId } from "@/shared/lib/id";
import { toSentenceWork } from "./videoLessons.mappers";
import type { LessonAnswerBody, MyVideoAssignmentDto } from "./videoLessons.types";

export const LESSON_WORK_KINDS = {
  WATCHED: "watched",
  RATED: "rated",
  WRITTEN: "written",
  WORD: "word",
} as const;

/** One thing a student did in a lesson. The server counts one `id` once, however often it is sent. */
export type LessonWork = { id: string } & (
  | { kind: typeof LESSON_WORK_KINDS.WATCHED; cueIndex: number }
  | { kind: typeof LESSON_WORK_KINDS.RATED; cueIndex: number; rating: SelfRating }
  | {
      kind: typeof LESSON_WORK_KINDS.WRITTEN;
      cueIndex: number;
      typed: string;
      correctCount: number;
      totalCount: number;
      score: number;
    }
  | { kind: typeof LESSON_WORK_KINDS.WORD; wordId: string; isSaved: boolean }
);
type LessonAnswer = Extract<LessonWork, { kind: "rated" | "written" }>;

const WIRE_RATINGS = {
  [SELF_RATINGS.HARD]: PRACTICE_SELF_RATINGS.HARD,
  [SELF_RATINGS.OK]: PRACTICE_SELF_RATINGS.OK,
  [SELF_RATINGS.GOOD]: PRACTICE_SELF_RATINGS.GOOD,
} as const;

const newId = () => randomId("lesson-");
export const watchedWork = (cueIndex: number): LessonWork => ({
  id: newId(),
  kind: LESSON_WORK_KINDS.WATCHED,
  cueIndex,
});
export const ratedWork = (cueIndex: number, rating: SelfRating): LessonWork => ({
  id: newId(),
  kind: LESSON_WORK_KINDS.RATED,
  cueIndex,
  rating,
});
export const wordWork = (wordId: string, isSaved: boolean): LessonWork => ({
  id: newId(),
  kind: LESSON_WORK_KINDS.WORD,
  wordId,
  isSaved,
});
/** Nothing typed is nothing written down: there is no work to record. */
export function writtenWork(cueIndex: number, result: ExerciseResult): LessonWork | undefined {
  const typed = result.typed[0]?.trim();
  if (!typed) return undefined;
  const { correctCount, totalCount, score } = result;
  return {
    id: newId(),
    kind: LESSON_WORK_KINDS.WRITTEN,
    cueIndex,
    typed,
    correctCount,
    totalCount,
    score: score ?? 0,
  };
}

export function toAnswerBody(work: LessonAnswer): LessonAnswerBody {
  if (work.kind === LESSON_WORK_KINDS.RATED)
    return { clientAnswerId: work.id, kind: "SHADOWING", selfRating: WIRE_RATINGS[work.rating] };
  const { typed, correctCount, totalCount, score } = work;
  return { clientAnswerId: work.id, kind: "DICTATION", typed, correctCount, totalCount, score };
}

/** What the server has, with the work still on its way on top, so a slow line never undoes a step. */
export function progressWith(
  assignment: MyVideoAssignmentDto,
  learnerId: string,
  pending: readonly LessonWork[],
): VideoProgress {
  const { sentences, savedWordIds, completedAt } = assignment.progress;
  const base: VideoProgress = {
    assignmentId: assignment.id,
    learnerId,
    ...toSentenceWork(sentences),
    savedWordIds,
    updatedAt: completedAt ?? "",
    ...(completedAt ? { completedAt } : {}),
  };
  return pending.reduce(withWork, base);
}

function withWork(progress: VideoProgress, work: LessonWork): VideoProgress {
  if (work.kind === LESSON_WORK_KINDS.WORD) {
    const others = progress.savedWordIds.filter((id) => id !== work.wordId);
    return { ...progress, savedWordIds: work.isSaved ? [...others, work.wordId] : others };
  }
  const key = String(work.cueIndex);
  if (work.kind === LESSON_WORK_KINDS.WATCHED)
    return {
      ...progress,
      watchedCueIndexes: [...new Set([...progress.watchedCueIndexes, work.cueIndex])],
    };
  if (work.kind === LESSON_WORK_KINDS.RATED) {
    const tries = (progress.spoken[key]?.tries ?? 0) + 1;
    return { ...progress, spoken: { ...progress.spoken, [key]: { rating: work.rating, tries } } };
  }
  const { best, tries } = progress.written[key] ?? { best: 0, tries: 0 };
  return {
    ...progress,
    written: { ...progress.written, [key]: { best: Math.max(best, work.score), tries: tries + 1 } },
  };
}
