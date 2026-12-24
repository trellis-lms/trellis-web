import { viewerTimeZone } from "@/shared/lib/viewerTimeZone";
import { REVIEW_STATES } from "../review/review.constants";
import { effectiveDue, learnerCards, studyDayOf, studyDayStart, addDays } from "../review/review.selectors";
import type { ReviewCard, ReviewStore } from "../review/review.types";
import { matchingPieces, piecesFromPronunciation } from "../videoStudy/videoStudy.pronunciation";
import type { TranscriptSegment } from "../videoStudy/videoStudy.types";
import {
  CLOZE_LADDER,
  EXERCISE_KINDS,
  EXERCISE_OUTCOMES,
  KNOWN_AFTER_DAYS,
  MASTERY,
  PRACTICE_REASONS,
  PRACTICE_SET_SIZE,
  SHAKY_ATTEMPTS_FOR_CARD,
} from "./videoPractice.constants";
import type {
  ExerciseAttempt,
  ExerciseKind,
  ExerciseSentence,
  Mastery,
  PracticeSentence,
  PracticeSetItem,
} from "./videoPractice.types";

const PUNCTUATION = /[^\p{L}\p{N}]+/gu;

/** Case, punctuation and spacing do not make a new sentence; an accent does. */
export function sentenceKey(text: string): string {
  return text.normalize("NFC").toLowerCase().replace(PUNCTUATION, " ").trim();
}

/** The sentence a card was made from, in the shape the exercises and the attempt log take. */
export function cardSentenceOf(card: ReviewCard): ExerciseSentence {
  return {
    text: card.surface,
    startMs: card.sentence?.startMs ?? 0,
    endMs: card.sentence?.endMs ?? 0,
    language: card.language,
    // The line's own pieces carry zhuyin, kana and the doubt mark; the flat list is the fallback.
    pieces:
      matchingPieces(card.surface, card.sentence?.readingPieces) ??
      piecesFromPronunciation(card.surface, card.language, card.pronunciation),
  };
}

/** Samples and uploads have one version of their transcript; the backend will number the others. */
const FIRST_REVISION = 1;

export function practiceSentenceOf(input: {
  videoId: string;
  videoTitle: string;
  transcriptId: string | null;
  isSpokenInVideo: boolean;
  language: string;
  segment: TranscriptSegment;
  index: number;
  translation: string;
}): PracticeSentence {
  const { segment } = input;
  return {
    ref: {
      videoId: input.videoId,
      transcriptRevision: FIRST_REVISION,
      cueIndex: input.index,
      startMs: segment.startMs,
      endMs: segment.endMs,
      textKey: sentenceKey(segment.text),
    },
    text: segment.text,
    startMs: segment.startMs,
    endMs: segment.endMs,
    language: input.language,
    pieces: segment.pieces,
    videoTitle: input.videoTitle,
    transcriptId: input.transcriptId,
    isSpokenInVideo: input.isSpokenInVideo,
    translation: input.translation,
  };
}

/** The learner's attempts on one video, oldest first, grouped by sentence. */
export function attemptsBySentence(
  store: ReviewStore,
  learnerId: string,
  videoId: string,
): ReadonlyMap<string, ExerciseAttempt[]> {
  const groups = new Map<string, ExerciseAttempt[]>();
  for (const attempt of store.exerciseAttempts) {
    if (attempt.learnerId !== learnerId || attempt.sentenceRef.videoId !== videoId) continue;
    const group = groups.get(attempt.sentenceRef.textKey);
    if (group) group.push(attempt);
    else groups.set(attempt.sentenceRef.textKey, [attempt]);
  }
  for (const group of groups.values()) group.sort((a, b) => a.at.localeCompare(b.at));
  return groups;
}

export function sentenceAttempts(
  store: ReviewStore,
  learnerId: string,
  videoId: string,
  textKey: string,
): ExerciseAttempt[] {
  return attemptsBySentence(store, learnerId, videoId).get(textKey) ?? [];
}

function sinceLastMiss(attempts: readonly ExerciseAttempt[]): readonly ExerciseAttempt[] {
  return attempts.slice(attempts.findLastIndex((item) => item.outcome === EXERCISE_OUTCOMES.MISSED) + 1);
}

/** Known: good on two different study days with no miss since. Any other practised sentence is being learned. */
export function sentenceMastery(
  attempts: readonly ExerciseAttempt[],
  zone: string = viewerTimeZone(),
): Mastery {
  if (!attempts.length) return MASTERY.NEW;
  const days = new Set(
    sinceLastMiss(attempts)
      .filter((item) => item.outcome === EXERCISE_OUTCOMES.FINE)
      .map((item) => studyDayOf(item.at, zone)),
  );
  return days.size >= KNOWN_AFTER_DAYS ? MASTERY.KNOWN : MASTERY.LEARNING;
}

/** A miss, or two shaky attempts in a row, is what brings a sentence back as a card. */
export function needsSentenceCard(attempts: readonly ExerciseAttempt[]): boolean {
  if (attempts.at(-1)?.outcome === EXERCISE_OUTCOMES.MISSED) return true;
  const latest = attempts.slice(-SHAKY_ATTEMPTS_FOR_CARD);
  return (
    latest.length === SHAKY_ATTEMPTS_FOR_CARD &&
    latest.every((item) => item.outcome === EXERCISE_OUTCOMES.SHAKY)
  );
}

/** One blank, then two, then three, then dictation: one step for each good answer since the last miss. */
export function ladderStep(attempts: readonly ExerciseAttempt[]): { kind: ExerciseKind; blanks: number } {
  const typed = sinceLastMiss(attempts).filter(
    (item) =>
      item.outcome === EXERCISE_OUTCOMES.FINE &&
      (item.kind === EXERCISE_KINDS.CLOZE || item.kind === EXERCISE_KINDS.DICTATION),
  ).length;
  const blanks = CLOZE_LADDER.FIRST + typed;
  return blanks > CLOZE_LADDER.LAST
    ? { kind: EXERCISE_KINDS.DICTATION, blanks: CLOZE_LADDER.LAST }
    : { kind: EXERCISE_KINDS.CLOZE, blanks };
}

/** How a sentence card is asked, from where it is in its schedule. */
export function sentenceCardExercise(card: ReviewCard): { kind: ExerciseKind; blanks: number } {
  switch (card.state) {
    case REVIEW_STATES.LEARNING:
    case REVIEW_STATES.RELEARNING:
      return { kind: EXERCISE_KINDS.CLOZE, blanks: CLOZE_LADDER.FIRST };
    case REVIEW_STATES.REVIEW:
      return {
        kind: card.reps % 2 === 0 ? EXERCISE_KINDS.DICTATION : EXERCISE_KINDS.LISTEN_REPEAT,
        blanks: CLOZE_LADDER.LAST,
      };
    default:
      return { kind: EXERCISE_KINDS.LISTEN_REPEAT, blanks: CLOZE_LADDER.LAST };
  }
}

/**
 * "Practise what you have not got": the video's due sentence cards, then the sentences being learned
 * (the ones just missed first), then new ones in the order of the video. Known sentences stay out.
 */
export function buildPracticeSet(
  store: ReviewStore,
  learnerId: string,
  videoId: string,
  sentences: readonly { text: string }[],
  now: string,
  zone: string = viewerTimeZone(),
): PracticeSetItem[] {
  const attempts = attemptsBySentence(store, learnerId, videoId);
  const dayEnd = studyDayStart(addDays(studyDayOf(now, zone), 1), zone);
  const due = new Set(
    learnerCards(store, learnerId).flatMap((card) =>
      card.sentence?.videoId === videoId &&
      card.state !== REVIEW_STATES.SUSPENDED &&
      card.state !== REVIEW_STATES.NEW &&
      effectiveDue(card) < dayEnd
        ? [card.sentence.textKey]
        : [],
    ),
  );
  const order = [
    PRACTICE_REASONS.DUE,
    PRACTICE_REASONS.MISSED,
    PRACTICE_REASONS.LEARNING,
    PRACTICE_REASONS.NEW,
  ];
  const seen = new Set<string>();
  const items = sentences.flatMap(({ text }, index): PracticeSetItem[] => {
    const key = sentenceKey(text);
    if (!key || seen.has(key)) return [];
    seen.add(key);
    const own = attempts.get(key) ?? [];
    const mastery = sentenceMastery(own, zone);
    const last = own.at(-1);
    const missedAt = last?.outcome === EXERCISE_OUTCOMES.MISSED ? last.at : null;
    if (due.has(key)) return [{ index, reason: PRACTICE_REASONS.DUE, missedAt, ...ladderStep(own) }];
    if (mastery === MASTERY.KNOWN) return [];
    const reason = missedAt
      ? PRACTICE_REASONS.MISSED
      : mastery === MASTERY.LEARNING
        ? PRACTICE_REASONS.LEARNING
        : PRACTICE_REASONS.NEW;
    return [{ index, reason, missedAt, ...ladderStep(own) }];
  });
  return items
    .toSorted((a, b) => order.indexOf(a.reason) - order.indexOf(b.reason) || a.index - b.index)
    .slice(0, PRACTICE_SET_SIZE);
}
