import { VIDEO_EXERCISE_KINDS } from "@/entities/learning/videoPractice/exerciseRegistry";
import type { ExerciseResult, TypedAnswer } from "@/entities/learning/videoPractice/videoPractice.types";
import type { PracticeAnswerBody } from "../videoStudy.api";
import {
  PRACTICE_EXERCISE_KINDS,
  PRACTICE_SELF_RATINGS,
  SELF_RATINGS,
  type SelfRating,
} from "../videoStudy.constants";

const WIRE_SELF_RATINGS: Record<SelfRating, NonNullable<PracticeAnswerBody["selfRating"]>> = {
  [SELF_RATINGS.HARD]: PRACTICE_SELF_RATINGS.HARD,
  [SELF_RATINGS.OK]: PRACTICE_SELF_RATINGS.OK,
  [SELF_RATINGS.GOOD]: PRACTICE_SELF_RATINGS.GOOD,
};

type AnswerFields = Pick<PracticeAnswerBody, "kind" | "selfRating" | "typed" | "blanks">;

/** The part of an answer body a self-rated result decides; typed answers are sent when they are checked. */
export function selfRatedFields(result: ExerciseResult): AnswerFields | null {
  const { wireKind } = VIDEO_EXERCISE_KINDS[result.kind];
  if (!wireKind || !result.selfRating) return null;
  return { kind: wireKind, selfRating: WIRE_SELF_RATINGS[result.selfRating] };
}

export function typedFields(answer: TypedAnswer): AnswerFields {
  return answer.kind === "dictation"
    ? { kind: PRACTICE_EXERCISE_KINDS.DICTATION, typed: answer.typed }
    : { kind: PRACTICE_EXERCISE_KINDS.FILL_BLANK, blanks: [...answer.blanks] };
}

/** The line an answer is about, named so the server can find its own copy of the sentence. */
export type PracticedLine = {
  videoId: string;
  videoTitle?: string | undefined;
  transcriptId?: string | undefined;
  reviewCardId?: string | undefined;
  language: string;
  text: string;
  startMs: number;
  endMs: number;
  translation?: string | undefined;
};

export function practiceAnswerBody(
  line: PracticedLine,
  fields: AnswerFields,
  context: NonNullable<PracticeAnswerBody["context"]>,
): PracticeAnswerBody {
  const { videoId, videoTitle, transcriptId, reviewCardId, language, translation } = line;
  // The server takes the words from its own copy; only a line the browser alone holds sends them.
  const isHeld = Boolean(transcriptId ?? reviewCardId);
  return {
    videoId,
    language,
    ...fields,
    segmentStartMs: line.startMs,
    segmentEndMs: line.endMs,
    context,
    ...(transcriptId ? { transcriptId } : {}),
    ...(reviewCardId ? { reviewCardId } : {}),
    ...(isHeld ? {} : { sentence: line.text }),
    ...(videoTitle ? { videoTitle } : {}),
    ...(translation ? { translation } : {}),
  };
}
