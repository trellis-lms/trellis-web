import type { InstructorModel, InstructorResult } from "@/entities/instructor/model/instructor.types";
import { REVIEW_CARD_TYPES, videoDeckId } from "../review/review.constants";
import { cardIdOf, newSchedule } from "../review/review.preview";
import { sentenceCardSettings } from "../review/review.selectors";
import { TOPIC_CHOICES } from "../review/review.topics.constants";
import type { ReviewCard } from "../review/review.types";
import { pronunciationOf } from "../videoStudy/videoStudy.pronunciation";
import { needsSentenceCard, sentenceAttempts } from "./videoPractice.selectors";
import type { ExerciseAttempt, PracticeSentence, RecordAttemptCommand } from "./videoPractice.types";

const HASH_SEED = 5381;
const HASH_FACTOR = 33;
const HASH_RADIX = 36;

/** A short, stable stand-in for the text, so the card's address does not carry a whole sentence. */
export function shortHash(text: string): string {
  let hash = HASH_SEED;
  for (const character of text) hash = (Math.imul(hash, HASH_FACTOR) ^ (character.codePointAt(0) ?? 0)) >>> 0;
  return hash.toString(HASH_RADIX);
}

export function sentenceCardId(learnerId: string, sentence: PracticeSentence): string {
  return cardIdOf(learnerId, sentence.language, `${sentence.ref.videoId}-${shortHash(sentence.ref.textKey)}`);
}

/** One card per learner and sentence: saving or missing it again changes nothing. */
export function saveSentenceCard(
  model: InstructorModel,
  learnerId: string,
  sentence: PracticeSentence,
  now: string,
): InstructorModel {
  const id = sentenceCardId(learnerId, sentence);
  if (!sentence.ref.textKey || model.reviewCards.some((card) => card.id === id)) return model;
  const card: ReviewCard = {
    ...newSchedule(now),
    id,
    learnerId,
    cardType: REVIEW_CARD_TYPES.SENTENCE,
    sentence: {
      ...sentence.ref,
      videoTitle: sentence.videoTitle,
      transcriptId: sentence.transcriptId,
      isSpokenInVideo: sentence.isSpokenInVideo,
    },
    pronunciation: pronunciationOf(sentence.text, sentence.language, sentence.pieces),
    surface: sentence.text,
    lemma: sentence.ref.textKey,
    meaning: sentence.translation,
    partOfSpeech: null,
    language: sentence.language,
    topic: null,
    topicChoice: TOPIC_CHOICES.AUTOMATIC,
    topicSuggestions: [],
    deckId: videoDeckId(sentence.ref.videoId),
    sources: [],
    note: "",
    createdAt: now,
    resumeState: null,
    buriedUntil: null,
    revision: 0,
  };
  return { ...model, reviewCards: [...model.reviewCards, card] };
}

/** Un-saving removes a card never answered, unless a miss would have made it anyway. */
export function removeSentenceCard(
  model: InstructorModel,
  learnerId: string,
  sentence: PracticeSentence,
): InstructorModel {
  const id = sentenceCardId(learnerId, sentence);
  const attempts = sentenceAttempts(model, learnerId, sentence.ref.videoId, sentence.ref.textKey);
  if (needsSentenceCard(attempts)) return model;
  return {
    ...model,
    reviewCards: model.reviewCards.filter((card) => card.id !== id || card.reps > 0),
  };
}

/** Appends one attempt, and makes the sentence a card when the learner is not getting it. */
export function recordExerciseAttempt(
  model: InstructorModel,
  learnerId: string,
  { id, sentence, context, result }: RecordAttemptCommand,
  now: string,
): InstructorResult {
  if (model.exerciseAttempts.some((item) => item.id === id && item.learnerId === learnerId))
    return { ok: true, model };
  const attempt: ExerciseAttempt = {
    id,
    learnerId,
    sentenceRef: sentence.ref,
    sentence: {
      text: sentence.text,
      language: sentence.language,
      pieces: sentence.pieces,
      translation: sentence.translation,
      videoTitle: sentence.videoTitle,
      transcriptId: sentence.transcriptId,
      isSpokenInVideo: sentence.isSpokenInVideo,
    },
    kind: result.kind,
    context,
    score: result.score,
    selfRating: result.selfRating,
    answer: result.typed.length ? result.typed.join(" / ") : null,
    outcome: result.outcome,
    at: now,
  };
  const next = { ...model, exerciseAttempts: [...model.exerciseAttempts, attempt] };
  const attempts = sentenceAttempts(next, learnerId, sentence.ref.videoId, sentence.ref.textKey);
  const makesCard = sentenceCardSettings(model, learnerId).automatic && needsSentenceCard(attempts);
  return { ok: true, model: makesCard ? saveSentenceCard(next, learnerId, sentence, now) : next };
}
