import { INSTRUCTOR_ERRORS as E } from "@/entities/instructor/model/instructor.constants";
import type { InstructorModel, InstructorResult } from "@/entities/instructor/model/instructor.types";
import { viewerTimeZone } from "@/shared/lib/viewerTimeZone";
import {
  DEFAULT_REVIEW_LANGUAGE,
  MS_PER_DAY,
  OWN_DECK_ID,
  REVIEW_ACTIONS,
  REVIEW_ALGORITHM_VERSION,
  REVIEW_CARD_ID_PREFIX,
  REVIEW_CARD_TYPES,
  REVIEW_STATES,
  SENTENCE_CARD_LIMITS,
} from "./review.constants";
import { addDays, findReviewCard, studyDayOf, studyDayStart } from "./review.selectors";
import { TOPIC_CHOICES } from "./review.topics.constants";
import { sampleTopicOf } from "./review.topics.fixtures";
import type {
  CardEdit,
  CardSchedule,
  ReviewAction,
  ReviewAnswerCommand,
  ReviewCard,
  ReviewLog,
  ReviewSource,
  SavedWordInput,
  SentenceCardSettings,
  WordTopic,
} from "./review.types";

const ELAPSED_DECIMALS = 100;
const MIN_STEMMED_LENGTH = 3;

/**
 * The base form of a saved word, so "passions" joins the card of "passion". A plain English plural
 * rule is enough for the mock; the backend replaces it with a real lemmatiser, and other languages
 * keep the word as written.
 */
export function lemmaOf(surface: string, language: string): string {
  const words = surface.trim().toLowerCase().split(/\s+/);
  const last = words.pop() ?? "";
  if (language !== DEFAULT_REVIEW_LANGUAGE || last.length <= MIN_STEMMED_LENGTH)
    return [...words, last].join(" ");
  let stem = last;
  if (/[^aeiou]ies$/.test(last)) stem = `${last.slice(0, -3)}y`;
  else if (/(ss|x|z|ch|sh)es$/.test(last)) stem = last.slice(0, -2);
  else if (/[^su]s$/.test(last)) stem = last.slice(0, -1);
  return [...words, stem].join(" ");
}

export function cardIdOf(learnerId: string, language: string, lemma: string): string {
  return `${REVIEW_CARD_ID_PREFIX}${learnerId}:${language}:${encodeURIComponent(lemma)}`;
}

export function scheduleOf(card: ReviewCard): CardSchedule {
  return {
    state: card.state,
    due: card.due,
    stability: card.stability,
    difficulty: card.difficulty,
    reps: card.reps,
    lapses: card.lapses,
    lastReviewedAt: card.lastReviewedAt,
    learningStep: card.learningStep,
    scheduledDays: card.scheduledDays,
  };
}

export function newSchedule(now: string): CardSchedule {
  return {
    state: REVIEW_STATES.NEW,
    due: now,
    stability: 0,
    difficulty: 0,
    reps: 0,
    lapses: 0,
    lastReviewedAt: null,
    learningStep: 0,
    scheduledDays: 0,
  };
}

/** A key term is one source however its example is later edited, so it is matched by id, not by text. */
const sameSource = (a: ReviewSource, b: ReviewSource) =>
  a.keyTermId || b.keyTermId
    ? a.assessmentId === b.assessmentId && a.keyTermId === b.keyTermId
    : a.text === b.text && a.lessonId === b.lessonId;

function replaceCard(model: InstructorModel, card: ReviewCard): InstructorModel {
  return { ...model, reviewCards: model.reviewCards.map((item) => (item.id === card.id ? card : item)) };
}

/**
 * Saves a word as a card. One card per word: when the learner already has a card for the same base
 * form, the sentence joins that card instead of making a second one.
 */
export function saveWordCard(
  model: InstructorModel,
  learnerId: string,
  input: SavedWordInput,
  now: string,
): InstructorModel {
  const lemma = lemmaOf(input.surface, input.language);
  const id = cardIdOf(learnerId, input.language, lemma);
  const existing = model.reviewCards.find((card) => card.id === id);
  if (existing) {
    if (existing.sources.some((source) => sameSource(source, input.source))) return model;
    return replaceCard(model, {
      ...existing,
      sources: [...existing.sources, input.source],
      meaning: existing.meaning || input.meaning,
      revision: existing.revision + 1,
    });
  }
  const card: ReviewCard = {
    ...newSchedule(now),
    id,
    learnerId,
    cardType: REVIEW_CARD_TYPES.WORD,
    sentence: null,
    pronunciation: [...(input.pronunciation ?? [])],
    surface: input.surface.trim(),
    lemma,
    meaning: input.meaning,
    partOfSpeech: input.partOfSpeech ?? null,
    language: input.language,
    ...sampleTopicOf(lemma, input.language),
    deckId: input.deckId,
    sources: [input.source],
    note: "",
    createdAt: now,
    resumeState: null,
    buriedUntil: null,
    revision: 0,
  };
  return { ...model, reviewCards: [...model.reviewCards, card] };
}

/** Un-saving a word takes its sentence off the card; a card never answered and left with none goes away. */
export function removeWordSource(
  model: InstructorModel,
  learnerId: string,
  surface: string,
  language: string,
  source: ReviewSource,
): InstructorModel {
  const card = model.reviewCards.find(
    (item) => item.id === cardIdOf(learnerId, language, lemmaOf(surface, language)),
  );
  if (!card) return model;
  const sources = card.sources.filter((item) => !sameSource(item, source));
  if (!sources.length && card.reps === 0)
    return { ...model, reviewCards: model.reviewCards.filter((item) => item.id !== card.id) };
  return replaceCard(model, { ...card, sources, revision: card.revision + 1 });
}

/**
 * Records one answer. A retried request with the same client id is answered from the log instead of
 * being counted twice; a stale revision is a conflict. The next schedule arrives computed (the session
 * owns the scheduler so its code stays out of the home page); the backend will compute it itself.
 */
export function applyReviewAnswer(
  model: InstructorModel,
  command: ReviewAnswerCommand,
  learnerId: string,
  now: string,
): InstructorResult {
  if (!command.clientReviewId.trim()) return { ok: false, error: E.REQUIRED };
  if (!Number.isFinite(command.durationMs) || command.durationMs < 0) return { ok: false, error: E.DURATION };
  const prior = model.reviewLogs.find(
    (log) => log.clientReviewId === command.clientReviewId && log.learnerId === learnerId,
  );
  if (prior)
    return prior.cardId === command.cardId && prior.rating === command.rating
      ? { ok: true, model }
      : { ok: false, error: E.CONFLICT };
  const card = findReviewCard(model, learnerId, command.cardId);
  if (!card) return { ok: false, error: E.NOT_FOUND };
  if (card.state === REVIEW_STATES.SUSPENDED || card.revision !== command.expectedRevision)
    return { ok: false, error: E.CONFLICT };
  const elapsed = card.lastReviewedAt ? (Date.parse(now) - Date.parse(card.lastReviewedAt)) / MS_PER_DAY : 0;
  const log: ReviewLog = {
    clientReviewId: command.clientReviewId,
    learnerId,
    cardId: card.id,
    word: card.surface,
    stateBefore: card.state,
    rating: command.rating,
    reviewedAt: now,
    elapsedDays: Math.round(Math.max(0, elapsed) * ELAPSED_DECIMALS) / ELAPSED_DECIMALS,
    scheduledDays: command.after.scheduledDays,
    dueAfter: command.after.due,
    durationMs: Math.round(command.durationMs),
    algorithmVersion: REVIEW_ALGORITHM_VERSION,
    before: scheduleOf(card),
  };
  const next: ReviewCard = { ...card, ...command.after, buriedUntil: null, revision: card.revision + 1 };
  return { ok: true, model: { ...replaceCard(model, next), reviewLogs: [...model.reviewLogs, log] } };
}

/** Puts the card back as it was and deletes the log row. Only the learner's most recent answer can be undone. */
export function undoReviewAnswer(
  model: InstructorModel,
  learnerId: string,
  clientReviewId: string,
): InstructorResult {
  const mine = model.reviewLogs.filter((log) => log.learnerId === learnerId);
  const last = mine[mine.length - 1];
  if (!last || last.clientReviewId !== clientReviewId || !last.before)
    return { ok: false, error: E.NOT_FOUND };
  const card = findReviewCard(model, learnerId, last.cardId);
  if (!card) return { ok: false, error: E.NOT_FOUND };
  return {
    ok: true,
    model: {
      ...replaceCard(model, { ...card, ...last.before, revision: card.revision + 1 }),
      reviewLogs: model.reviewLogs.filter((log) => log !== last),
    },
  };
}

export function applyCardAction(
  model: InstructorModel,
  learnerId: string,
  cardId: string,
  action: ReviewAction,
  now: string,
  zone: string = viewerTimeZone(),
): InstructorResult {
  const card = findReviewCard(model, learnerId, cardId);
  if (!card) return { ok: false, error: E.NOT_FOUND };
  const bump = { revision: card.revision + 1 };
  switch (action) {
    case REVIEW_ACTIONS.SUSPEND:
      if (card.state === REVIEW_STATES.SUSPENDED) return { ok: true, model };
      return {
        ok: true,
        model: replaceCard(model, {
          ...card,
          ...bump,
          resumeState: card.state,
          state: REVIEW_STATES.SUSPENDED,
        }),
      };
    case REVIEW_ACTIONS.RESUME:
      if (card.state !== REVIEW_STATES.SUSPENDED) return { ok: true, model };
      return {
        ok: true,
        model: replaceCard(model, {
          ...card,
          ...bump,
          state: card.resumeState ?? REVIEW_STATES.NEW,
          resumeState: null,
        }),
      };
    case REVIEW_ACTIONS.BURY:
      return {
        ok: true,
        model: replaceCard(model, {
          ...card,
          ...bump,
          buriedUntil: studyDayStart(addDays(studyDayOf(now, zone), 1), zone),
        }),
      };
    case REVIEW_ACTIONS.RESET:
      return {
        ok: true,
        model: replaceCard(model, {
          ...card,
          ...bump,
          ...newSchedule(now),
          resumeState: null,
          buriedUntil: null,
        }),
      };
    case REVIEW_ACTIONS.DELETE:
      return {
        ok: true,
        model: {
          ...model,
          reviewCards: model.reviewCards.filter((item) => item.id !== card.id),
          reviewLogs: model.reviewLogs.filter((log) => log.cardId !== card.id),
        },
      };
  }
}

/** One action on several cards, from the word list. A card that is gone by then is skipped, not an error. */
export function applyCardActions(
  model: InstructorModel,
  learnerId: string,
  cardIds: readonly string[],
  action: ReviewAction,
  now: string,
  zone: string = viewerTimeZone(),
): InstructorResult {
  if (!cardIds.length) return { ok: false, error: E.REQUIRED };
  let next = model;
  for (const cardId of cardIds) {
    const result = applyCardAction(next, learnerId, cardId, action, now, zone);
    if (result.ok) next = result.model;
  }
  return { ok: true, model: next };
}

export function moveReviewCards(
  model: InstructorModel,
  learnerId: string,
  cardIds: readonly string[],
  deckId: string,
): InstructorResult {
  if (!cardIds.length) return { ok: false, error: E.REQUIRED };
  if (deckId !== OWN_DECK_ID && !model.videoLessons.some((lesson) => lesson.id === deckId))
    return { ok: false, error: E.NOT_FOUND };
  const ids = new Set(cardIds);
  return {
    ok: true,
    model: {
      ...model,
      reviewCards: model.reviewCards.map((card) =>
        // A sentence belongs to its video, so it stays in that video's deck.
        card.cardType === REVIEW_CARD_TYPES.WORD &&
        ids.has(card.id) &&
        card.learnerId === learnerId &&
        card.deckId !== deckId
          ? { ...card, deckId, revision: card.revision + 1 }
          : card,
      ),
    },
  };
}

/** The learner's own choice of topic for some words, or none again. Sentences have no topic. */
export function setCardsTopic(
  model: InstructorModel,
  learnerId: string,
  cardIds: readonly string[],
  topic: WordTopic | null,
): InstructorResult {
  if (!cardIds.length) return { ok: false, error: E.REQUIRED };
  const ids = new Set(cardIds);
  return {
    ok: true,
    model: {
      ...model,
      reviewCards: model.reviewCards.map((card) =>
        card.cardType === REVIEW_CARD_TYPES.WORD &&
        ids.has(card.id) &&
        card.learnerId === learnerId &&
        card.topic !== topic
          ? { ...card, topic, topicChoice: TOPIC_CHOICES.LEARNER, revision: card.revision + 1 }
          : card,
      ),
    },
  };
}

/** The learner's own meaning and note; the scheduler's fields are not editable. */
export function editReviewCard(
  model: InstructorModel,
  learnerId: string,
  cardId: string,
  edit: CardEdit,
): InstructorResult {
  const card = findReviewCard(model, learnerId, cardId);
  if (!card) return { ok: false, error: E.NOT_FOUND };
  const meaning = edit.meaning.trim();
  if (!meaning) return { ok: false, error: E.REQUIRED };
  return {
    ok: true,
    model: replaceCard(model, { ...card, meaning, note: edit.note.trim(), revision: card.revision + 1 }),
  };
}

export function saveSentenceCardSettings(
  model: InstructorModel,
  settings: SentenceCardSettings,
): InstructorResult {
  const { newPerDay } = settings;
  if (
    !Number.isInteger(newPerDay) ||
    newPerDay < SENTENCE_CARD_LIMITS.MIN_NEW_PER_DAY ||
    newPerDay > SENTENCE_CARD_LIMITS.MAX_NEW_PER_DAY
  )
    return { ok: false, error: E.REQUIRED };
  const others = model.sentenceCardSettings.filter((item) => item.learnerId !== settings.learnerId);
  return { ok: true, model: { ...model, sentenceCardSettings: [...others, settings] } };
}

/** The first-visit guide is shown once per learner; "Hướng dẫn" in the header opens it again without touching this. */
export function markReviewGuideSeen(model: InstructorModel, learnerId: string): InstructorModel {
  return model.reviewGuideSeen.includes(learnerId)
    ? model
    : { ...model, reviewGuideSeen: [...model.reviewGuideSeen, learnerId] };
}
