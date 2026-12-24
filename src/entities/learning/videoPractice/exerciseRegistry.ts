import { PRACTICE_EXERCISE_KINDS, SELF_RATINGS, type SelfRating } from "../videoStudy/videoStudy.constants";
import { buildCloze, isClozeAnswerCorrect } from "../videoStudy/videoStudy.cloze";
import { compareDictation } from "../videoStudy/videoStudy.dictation";
import {
  CLOZE_LADDER,
  EXERCISE_KINDS,
  EXERCISE_NEEDS,
  EXERCISE_OUTCOME,
  EXERCISE_OUTCOMES,
  FULL_SCORE,
  LISTEN_REPEAT,
} from "./videoPractice.constants";
import type {
  ExerciseAnswer,
  ExerciseItem,
  ExerciseKind,
  ExerciseNeed,
  ExerciseOutcome,
  ExerciseResult,
  ExerciseSentence,
} from "./videoPractice.types";

type PracticeWireKind = (typeof PRACTICE_EXERCISE_KINDS)[keyof typeof PRACTICE_EXERCISE_KINDS];
type Grade = Pick<ExerciseResult, "score" | "correctCount" | "totalCount">;
type BuildOptions = { blanks: number };
type ExerciseDefinition<K extends ExerciseKind> = {
  needs: readonly ExerciseNeed[];
  /** The backend's name for the kind, or null while `video-practice/answers` does not know it. */
  wireKind: PracticeWireKind | null;
  /** Pure: the same sentence always gives the same item, so a retry sees what it saw before. */
  build: (sentence: ExerciseSentence, options: BuildOptions) => Extract<ExerciseItem, { kind: K }>;
  grade: (item: Extract<ExerciseItem, { kind: K }>, answer: ExerciseAnswer) => Grade;
  outcome: (grade: Grade, answer: ExerciseAnswer) => ExerciseOutcome;
};

const RATING_OUTCOMES: Record<SelfRating, ExerciseOutcome> = {
  [SELF_RATINGS.HARD]: EXERCISE_OUTCOMES.MISSED,
  [SELF_RATINGS.OK]: EXERCISE_OUTCOMES.SHAKY,
  [SELF_RATINGS.GOOD]: EXERCISE_OUTCOMES.FINE,
};

function scoreOutcome(score: number, shakyFrom: number, fineFrom: number): ExerciseOutcome {
  if (score >= fineFrom) return EXERCISE_OUTCOMES.FINE;
  return score >= shakyFrom ? EXERCISE_OUTCOMES.SHAKY : EXERCISE_OUTCOMES.MISSED;
}

const selfRated = {
  grade: (_item: ExerciseItem, answer: ExerciseAnswer): Grade => ({
    score: null,
    correctCount: answer.selfRating === SELF_RATINGS.HARD ? 0 : 1,
    totalCount: 1,
  }),
  outcome: (_grade: Grade, answer: ExerciseAnswer) => RATING_OUTCOMES[answer.selfRating ?? SELF_RATINGS.HARD],
};

/** Every way to practise a sentence. A new kind is one entry here and one component; no page changes. */
export const VIDEO_EXERCISE_KINDS: { readonly [K in ExerciseKind]: ExerciseDefinition<K> } = {
  [EXERCISE_KINDS.LISTEN_REPEAT]: {
    ...selfRated,
    needs: [EXERCISE_NEEDS.LISTEN],
    wireKind: PRACTICE_EXERCISE_KINDS.LISTEN_REPEAT,
    build: (sentence) => ({
      kind: EXERCISE_KINDS.LISTEN_REPEAT,
      pauseMs: Math.max(
        LISTEN_REPEAT.MIN_PAUSE_MS,
        (sentence.endMs - sentence.startMs) * LISTEN_REPEAT.PAUSE_RATIO,
      ),
    }),
  },
  [EXERCISE_KINDS.SHADOWING]: {
    ...selfRated,
    needs: [EXERCISE_NEEDS.LISTEN, EXERCISE_NEEDS.MICROPHONE],
    wireKind: PRACTICE_EXERCISE_KINDS.SHADOWING,
    build: () => ({ kind: EXERCISE_KINDS.SHADOWING }),
  },
  [EXERCISE_KINDS.DICTATION]: {
    needs: [EXERCISE_NEEDS.LISTEN, EXERCISE_NEEDS.KEYBOARD],
    wireKind: PRACTICE_EXERCISE_KINDS.DICTATION,
    build: (sentence) => ({
      kind: EXERCISE_KINDS.DICTATION,
      target: sentence.text,
      language: sentence.language,
      pieces: sentence.pieces,
    }),
    grade: (item, answer) => {
      const score = compareDictation(answer.typed[0] ?? "", item.target, item.language, item.pieces).accuracy;
      return { score, correctCount: score === FULL_SCORE ? 1 : 0, totalCount: 1 };
    },
    outcome: ({ score }) =>
      scoreOutcome(score ?? 0, EXERCISE_OUTCOME.DICTATION_SHAKY_FROM, EXERCISE_OUTCOME.DICTATION_FINE_FROM),
  },
  [EXERCISE_KINDS.CLOZE]: {
    needs: [EXERCISE_NEEDS.LISTEN, EXERCISE_NEEDS.KEYBOARD],
    wireKind: PRACTICE_EXERCISE_KINDS.FILL_BLANK,
    build: (sentence, { blanks }) => ({
      kind: EXERCISE_KINDS.CLOZE,
      parts: buildCloze(sentence.text, sentence.language, blanks, sentence.pieces),
      language: sentence.language,
    }),
    grade: (item, answer) => {
      const blanks = item.parts.flatMap((part) => (part.kind === "blank" ? [part] : []));
      const correctCount = blanks.filter((blank) =>
        isClozeAnswerCorrect(answer.typed[blank.slot] ?? "", blank.answer, item.language, blank.pieces),
      ).length;
      const totalCount = blanks.length;
      return {
        score: totalCount ? Math.round((correctCount / totalCount) * FULL_SCORE) : 0,
        correctCount,
        totalCount,
      };
    },
    outcome: ({ score }) =>
      scoreOutcome(score ?? 0, EXERCISE_OUTCOME.CLOZE_SHAKY_FROM, EXERCISE_OUTCOME.CLOZE_FINE_FROM),
  },
};

export const EXERCISE_ORDER: readonly ExerciseKind[] = Object.values(EXERCISE_KINDS);

/** The exercise that produced an answer the backend stored under this wire kind. */
export function exerciseKindOfWire(wireKind: PracticeWireKind): ExerciseKind | undefined {
  return EXERCISE_ORDER.find((kind) => VIDEO_EXERCISE_KINDS[kind].wireKind === wireKind);
}

function definitionOf<K extends ExerciseKind>(kind: K): ExerciseDefinition<K> {
  return VIDEO_EXERCISE_KINDS[kind];
}

export function buildExercise(
  kind: ExerciseKind,
  sentence: ExerciseSentence,
  blanks: number = CLOZE_LADDER.LAST,
): ExerciseItem {
  return definitionOf(kind).build(sentence, { blanks });
}

/** A sentence with no word long enough to hide cannot be a cloze, so it is written out whole. */
export function playableKind(kind: ExerciseKind, sentence: ExerciseSentence): ExerciseKind {
  if (kind !== EXERCISE_KINDS.CLOZE) return kind;
  const hasBlank = buildCloze(sentence.text, sentence.language, CLOZE_LADDER.FIRST).some(
    (part) => part.kind === "blank",
  );
  return hasBlank ? kind : EXERCISE_KINDS.DICTATION;
}

function gradeWith<K extends ExerciseKind>(
  kind: K,
  item: Extract<ExerciseItem, { kind: K }>,
  answer: ExerciseAnswer,
): ExerciseResult {
  const definition = definitionOf(kind);
  const grade = definition.grade(item, answer);
  return {
    kind,
    ...grade,
    selfRating: answer.selfRating,
    typed: answer.typed,
    outcome: definition.outcome(grade, answer),
  };
}

export function gradeExercise(item: ExerciseItem, answer: ExerciseAnswer): ExerciseResult {
  switch (item.kind) {
    case EXERCISE_KINDS.CLOZE:
      return gradeWith(item.kind, item, answer);
    case EXERCISE_KINDS.DICTATION:
      return gradeWith(item.kind, item, answer);
    case EXERCISE_KINDS.LISTEN_REPEAT:
      return gradeWith(item.kind, item, answer);
    case EXERCISE_KINDS.SHADOWING:
      return gradeWith(item.kind, item, answer);
  }
}
