import {
  PRACTICE_EXERCISE_KINDS,
  PRACTICE_OUTCOMES,
  SELF_RATINGS,
  type SelfRating,
} from "../videoStudy/videoStudy.constants";
import { buildCloze } from "../videoStudy/videoStudy.cloze";
import {
  CLOZE_LADDER,
  EXERCISE_KINDS,
  EXERCISE_NEEDS,
  EXERCISE_OUTCOMES,
  LISTEN_REPEAT,
} from "./videoPractice.constants";
import type {
  ExerciseGrading,
  ExerciseItem,
  ExerciseKind,
  ExerciseNeed,
  ExerciseOutcome,
  ExerciseResult,
  ExerciseSentence,
} from "./videoPractice.types";

type PracticeWireKind = (typeof PRACTICE_EXERCISE_KINDS)[keyof typeof PRACTICE_EXERCISE_KINDS];
type BuildOptions = { blanks: number };
type ExerciseDefinition<K extends ExerciseKind> = {
  needs: readonly ExerciseNeed[];
  /** The backend's name for the kind, or null while `video-practice/answers` does not know it. */
  wireKind: PracticeWireKind | null;
  /** Pure: the same sentence always gives the same item, so a retry sees what it saw before. */
  build: (sentence: ExerciseSentence, options: BuildOptions) => Extract<ExerciseItem, { kind: K }>;
};

const RATING_OUTCOMES: Record<SelfRating, ExerciseOutcome> = {
  [SELF_RATINGS.HARD]: EXERCISE_OUTCOMES.MISSED,
  [SELF_RATINGS.OK]: EXERCISE_OUTCOMES.SHAKY,
  [SELF_RATINGS.GOOD]: EXERCISE_OUTCOMES.FINE,
};

const WIRE_OUTCOMES: Record<ExerciseGrading["outcome"], ExerciseOutcome> = {
  [PRACTICE_OUTCOMES.MISSED]: EXERCISE_OUTCOMES.MISSED,
  [PRACTICE_OUTCOMES.SHAKY]: EXERCISE_OUTCOMES.SHAKY,
  [PRACTICE_OUTCOMES.FINE]: EXERCISE_OUTCOMES.FINE,
};

/** Every way to practise a sentence. A new kind is one entry here and one component; no page changes. */
export const VIDEO_EXERCISE_KINDS: { readonly [K in ExerciseKind]: ExerciseDefinition<K> } = {
  [EXERCISE_KINDS.LISTEN_REPEAT]: {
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
    needs: [EXERCISE_NEEDS.LISTEN, EXERCISE_NEEDS.MICROPHONE],
    wireKind: PRACTICE_EXERCISE_KINDS.SHADOWING,
    build: () => ({ kind: EXERCISE_KINDS.SHADOWING }),
  },
  [EXERCISE_KINDS.DICTATION]: {
    needs: [EXERCISE_NEEDS.LISTEN, EXERCISE_NEEDS.KEYBOARD],
    wireKind: PRACTICE_EXERCISE_KINDS.DICTATION,
    build: (sentence) => ({ kind: EXERCISE_KINDS.DICTATION, language: sentence.language }),
  },
  [EXERCISE_KINDS.CLOZE]: {
    needs: [EXERCISE_NEEDS.LISTEN, EXERCISE_NEEDS.KEYBOARD],
    wireKind: PRACTICE_EXERCISE_KINDS.FILL_BLANK,
    build: (sentence, { blanks }) => ({
      kind: EXERCISE_KINDS.CLOZE,
      parts: buildCloze(sentence.text, sentence.language, blanks),
      language: sentence.language,
    }),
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

export function selfRatedResult(kind: ExerciseKind, selfRating: SelfRating): ExerciseResult {
  return {
    kind,
    score: null,
    selfRating,
    typed: [],
    correctCount: selfRating === SELF_RATINGS.HARD ? 0 : 1,
    totalCount: 1,
    outcome: RATING_OUTCOMES[selfRating],
  };
}

export function gradedResult(
  kind: ExerciseKind,
  typed: readonly string[],
  { score, correctCount, totalCount, outcome }: ExerciseGrading,
): ExerciseResult {
  return {
    kind,
    score,
    selfRating: null,
    typed,
    correctCount,
    totalCount,
    outcome: WIRE_OUTCOMES[outcome],
  };
}

/** A kind that is answered by typing, so it needs the server to mark it. */
export function isTypedKind(kind: ExerciseKind): boolean {
  return VIDEO_EXERCISE_KINDS[kind].needs.includes(EXERCISE_NEEDS.KEYBOARD);
}
