import { dayKey } from "@/shared/lib/format";
import { viewerTimeZone } from "@/shared/lib/viewerTimeZone";
import {
  CARD_KINDS,
  DAILY_LIMITS,
  DAYS_PER_MONTH,
  DAYS_PER_YEAR,
  INTERVAL_UNITS,
  LEARN_AHEAD_MINUTES,
  MS_PER_DAY,
  MS_PER_HOUR,
  MS_PER_MINUTE,
  NEW_CARD_EVERY,
  REVIEW_CARD_TYPES,
  REVIEW_RATINGS,
  REVIEW_STATES,
  SENTENCE_CARD_DEFAULTS,
  SESSION_BATCH_SIZE,
  STREAK_LOOKBACK_DAYS,
  STUDY_DAY_START_HOUR,
} from "./review.constants";
import type {
  BatchSummary,
  CardKind,
  DayDue,
  DayReviews,
  ReviewCard,
  ReviewLog,
  ReviewRating,
  ReviewState,
  ReviewStore,
  SentenceCardSettings,
  WordTopic,
} from "./review.types";

const OFFSET_LOCALE = "en-US";
const DAY_KEY_LENGTH = 10;
const MS_PER_SECOND = 1000;
const ACTIVE_STATES: ReadonlySet<ReviewState> = new Set([
  REVIEW_STATES.LEARNING,
  REVIEW_STATES.REVIEW,
  REVIEW_STATES.RELEARNING,
]);
const STEP_STATES: ReadonlySet<ReviewState> = new Set([REVIEW_STATES.LEARNING, REVIEW_STATES.RELEARNING]);

// --- Study days -------------------------------------------------------------------------------

/** How far a zone's wall clock is ahead of UTC at one instant, read from `Intl` so daylight saving is right. */
function zoneOffsetMs(instant: number, zone: string): number {
  const parts = new Intl.DateTimeFormat(OFFSET_LOCALE, {
    timeZone: zone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(instant));
  const part = (type: string) => Number(parts.find((item) => item.type === type)?.value);
  const wallAsUtc = Date.UTC(
    part("year"),
    part("month") - 1,
    part("day"),
    part("hour"),
    part("minute"),
    part("second"),
  );
  return wallAsUtc - Math.floor(instant / MS_PER_SECOND) * MS_PER_SECOND;
}

function parseDay(day: string): [number, number, number] {
  const [year = 0, month = 1, date = 1] = day.split("-").map(Number);
  return [year, month, date];
}

export function addDays(day: string, count: number): string {
  const [year, month, date] = parseDay(day);
  return new Date(Date.UTC(year, month - 1, date + count)).toISOString().slice(0, DAY_KEY_LENGTH);
}

/** The study day an instant belongs to: the viewer's calendar day, shifted so it turns over at 04:00. */
export function studyDayOf(instant: string, zone: string = viewerTimeZone()): string {
  return dayKey(new Date(Date.parse(instant) - STUDY_DAY_START_HOUR * MS_PER_HOUR).toISOString(), zone);
}

/** The instant a study day begins (04:00 in the zone). */
export function studyDayStart(day: string, zone: string = viewerTimeZone()): string {
  const [year, month, date] = parseDay(day);
  const guess = Date.UTC(year, month - 1, date, STUDY_DAY_START_HOUR);
  // The offset at the guess may sit on the other side of a daylight-saving change, so read it again at the result.
  const first = guess - zoneOffsetMs(guess, zone);
  return new Date(guess - zoneOffsetMs(first, zone)).toISOString();
}

export function daysBetween(from: string, to: string): string[] {
  const days: string[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) days.push(day);
  return days;
}

// --- Cards of one learner ---------------------------------------------------------------------

/**
 * The decks a card is in: its home deck (`deckId`, what "move to deck" changes) and every exam it has
 * a source from. An exam's deck is therefore the cards that came from it, even when each term joined a
 * card that already lived in a video's deck.
 */
export function cardDeckIds(card: ReviewCard): string[] {
  const exams = card.sources.flatMap((source) => (source.assessmentId ? [source.assessmentId] : []));
  return [...new Set([card.deckId, ...exams])];
}
export const cardInDeck = (card: ReviewCard, deckId: string) => cardDeckIds(card).includes(deckId);

export function learnerCards(store: ReviewStore, learnerId: string): ReviewCard[] {
  return store.reviewCards.filter((card) => card.learnerId === learnerId);
}

export function learnerLogs(store: ReviewStore, learnerId: string): ReviewLog[] {
  return store.reviewLogs.filter((log) => log.learnerId === learnerId);
}

export function findReviewCard(
  store: ReviewStore,
  learnerId: string,
  cardId: string,
): ReviewCard | undefined {
  return store.reviewCards.find((card) => card.id === cardId && card.learnerId === learnerId);
}

export function isBuried(card: ReviewCard, now: string): boolean {
  return card.buriedUntil !== null && card.buriedUntil > now;
}

/** When the card is next asked: a buried card is not asked before its burial ends. */
export function effectiveDue(card: ReviewCard): string {
  return card.buriedUntil !== null && card.buriedUntil > card.due ? card.buriedUntil : card.due;
}

// --- Queue ------------------------------------------------------------------------------------

/** The learner's own choice, or the defaults until they make one. */
export function sentenceCardSettings(store: ReviewStore, learnerId: string): SentenceCardSettings {
  return (
    store.sentenceCardSettings.find((item) => item.learnerId === learnerId) ?? {
      learnerId,
      automatic: SENTENCE_CARD_DEFAULTS.AUTOMATIC,
      newPerDay: SENTENCE_CARD_DEFAULTS.NEW_PER_DAY,
    }
  );
}

export type TodayCounts = { newDone: number; newSentencesDone: number; reviewsDone: number };

/** What the learner has already answered in the current study day, against the day limits. */
export function todayCounts(
  store: ReviewStore,
  learnerId: string,
  now: string,
  zone: string = viewerTimeZone(),
): TodayCounts {
  const today = studyDayOf(now, zone);
  const logs = learnerLogs(store, learnerId).filter((log) => studyDayOf(log.reviewedAt, zone) === today);
  const firstAnswers = logs.filter((log) => log.stateBefore === REVIEW_STATES.NEW);
  const sentenceIds = new Set(
    store.reviewCards.flatMap((card) => (card.cardType === REVIEW_CARD_TYPES.SENTENCE ? [card.id] : [])),
  );
  return {
    newDone: firstAnswers.length,
    newSentencesDone: firstAnswers.filter((log) => sentenceIds.has(log.cardId)).length,
    reviewsDone: logs.filter((log) => log.stateBefore === REVIEW_STATES.REVIEW).length,
  };
}

export type QueueOptions = {
  deckId?: string | null;
  topic?: WordTopic | null;
  language?: string | null;
  zone?: string;
  /** "Learn more new words": new cards beyond today's limit, one batch of them. */
  extraNew?: boolean;
};

/**
 * Today's whole queue: learning cards due (or due within the learn-ahead window), then reviews due
 * today with the most overdue first, with new cards mixed in, capped by what is left of the day limits.
 * New sentences have a smaller limit of their own inside the one for new cards, and are picked first:
 * a line missed today would otherwise wait behind every word saved before it.
 */
export function dayQueue(
  store: ReviewStore,
  learnerId: string,
  now: string,
  options: QueueOptions = {},
): ReviewCard[] {
  const zone = options.zone ?? viewerTimeZone();
  const counts = todayCounts(store, learnerId, now, zone);
  const dayEnd = studyDayStart(addDays(studyDayOf(now, zone), 1), zone);
  const learnAhead = new Date(Date.parse(now) + LEARN_AHEAD_MINUTES * MS_PER_MINUTE).toISOString();
  const open = learnerCards(store, learnerId).filter(
    (card) =>
      card.state !== REVIEW_STATES.SUSPENDED &&
      !isBuried(card, now) &&
      (!options.deckId || cardInDeck(card, options.deckId)) &&
      (!options.topic || card.topic === options.topic) &&
      (!options.language || card.language === options.language),
  );
  const byDue = (a: ReviewCard, b: ReviewCard) => a.due.localeCompare(b.due) || a.id.localeCompare(b.id);
  const learning = open
    .filter((card) => STEP_STATES.has(card.state) && card.due <= learnAhead)
    .toSorted(byDue);
  const reviews = open
    .filter((card) => card.state === REVIEW_STATES.REVIEW && card.due < dayEnd)
    .toSorted(byDue)
    .slice(0, Math.max(0, DAILY_LIMITS.REVIEWS - counts.reviewsDone));
  const byAge = (a: ReviewCard, b: ReviewCard) =>
    a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);
  const newCards = open.filter((card) => card.state === REVIEW_STATES.NEW).toSorted(byAge);
  const newLeft = options.extraNew
    ? SESSION_BATCH_SIZE
    : Math.max(0, DAILY_LIMITS.NEW_CARDS - counts.newDone);
  const sentencesLeft = options.extraNew
    ? SESSION_BATCH_SIZE
    : Math.max(0, sentenceCardSettings(store, learnerId).newPerDay - counts.newSentencesDone);
  const sentences = newCards
    .filter((card) => card.cardType === REVIEW_CARD_TYPES.SENTENCE)
    .slice(0, Math.min(newLeft, sentencesLeft));
  const words = newCards
    .filter((card) => card.cardType === REVIEW_CARD_TYPES.WORD)
    .slice(0, newLeft - sentences.length);
  const fresh = [...sentences, ...words].toSorted(byAge);
  const queue: ReviewCard[] = [];
  let next = 0;
  [...learning, ...reviews].forEach((card, index) => {
    queue.push(card);
    const fill = fresh[next];
    if ((index + 1) % NEW_CARD_EVERY === 0 && fill) {
      queue.push(fill);
      next += 1;
    }
  });
  return [...queue, ...fresh.slice(next)];
}

/** The next batch of a session: at most `SESSION_BATCH_SIZE` cards. */
export function buildQueue(
  store: ReviewStore,
  learnerId: string,
  now: string,
  options: QueueOptions = {},
): ReviewCard[] {
  return dayQueue(store, learnerId, now, options).slice(0, SESSION_BATCH_SIZE);
}

export type QueueCounts = { new: number; learning: number; review: number };

export function queueCounts(cards: readonly ReviewCard[]): QueueCounts {
  return {
    new: cards.filter((card) => card.state === REVIEW_STATES.NEW).length,
    learning: cards.filter((card) => STEP_STATES.has(card.state)).length,
    review: cards.filter((card) => card.state === REVIEW_STATES.REVIEW).length,
  };
}

// --- Calendar ---------------------------------------------------------------------------------

function emptyRatings(): Record<ReviewRating, number> {
  return {
    [REVIEW_RATINGS.AGAIN]: 0,
    [REVIEW_RATINGS.HARD]: 0,
    [REVIEW_RATINGS.GOOD]: 0,
    [REVIEW_RATINGS.EASY]: 0,
  };
}

/** Answers per study day between two days (inclusive), split by rating, with the time spent. Every day is present. */
export function reviewsByDay(
  store: ReviewStore,
  learnerId: string,
  from: string,
  to: string,
  zone: string = viewerTimeZone(),
): DayReviews[] {
  const days = new Map<string, DayReviews & { ms: number }>(
    daysBetween(from, to).map((day) => [day, { day, total: 0, byRating: emptyRatings(), minutes: 0, ms: 0 }]),
  );
  for (const log of learnerLogs(store, learnerId)) {
    const entry = days.get(studyDayOf(log.reviewedAt, zone));
    if (!entry) continue;
    entry.total += 1;
    entry.byRating[log.rating] += 1;
    entry.ms += log.durationMs;
  }
  return [...days.values()].map(({ ms, ...entry }) => ({ ...entry, minutes: ms / MS_PER_MINUTE }));
}

/**
 * Cards falling due per study day between two days (inclusive). Today's bucket also holds what is
 * overdue; days before today are empty. New and suspended cards are not "due".
 */
export function dueByDay(
  store: ReviewStore,
  learnerId: string,
  from: string,
  to: string,
  now: string,
  zone: string = viewerTimeZone(),
): DayDue[] {
  const today = studyDayOf(now, zone);
  const counts = new Map(daysBetween(from, to).map((day): [string, number] => [day, 0]));
  for (const card of learnerCards(store, learnerId)) {
    if (!ACTIVE_STATES.has(card.state)) continue;
    const dueDay = studyDayOf(effectiveDue(card), zone);
    const day = dueDay < today ? today : dueDay;
    const count = counts.get(day);
    if (count !== undefined) counts.set(day, count + 1);
  }
  return [...counts].map(([day, count]) => ({ day, count }));
}

// --- Summary and streak -----------------------------------------------------------------------

/** Consecutive study days with at least one answer, ending today (or yesterday, while today is still open). */
export function streakDays(
  store: ReviewStore,
  learnerId: string,
  now: string,
  zone: string = viewerTimeZone(),
): number {
  const active = new Set(learnerLogs(store, learnerId).map((log) => studyDayOf(log.reviewedAt, zone)));
  const today = studyDayOf(now, zone);
  let day = active.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (active.has(day) && streak < STREAK_LOOKBACK_DAYS) {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
}

export function batchSummary(
  batch: readonly ReviewLog[],
  store: ReviewStore,
  learnerId: string,
  now: string,
  zone: string = viewerTimeZone(),
): BatchSummary {
  const onReviewCards = batch.filter((log) => log.stateBefore === REVIEW_STATES.REVIEW);
  const known = onReviewCards.filter(
    (log) => log.rating === REVIEW_RATINGS.GOOD || log.rating === REVIEW_RATINGS.EASY,
  );
  const upcoming = learnerCards(store, learnerId)
    .filter((card) => ACTIVE_STATES.has(card.state))
    .map(effectiveDue)
    .filter((due) => due > now)
    .toSorted();
  return {
    done: batch.length,
    again: batch.filter((log) => log.rating === REVIEW_RATINGS.AGAIN).length,
    durationMs: batch.reduce((total, log) => total + log.durationMs, 0),
    retention: onReviewCards.length ? known.length / onReviewCards.length : null,
    nextDue: upcoming[0] ?? null,
    streak: streakDays(store, learnerId, now, zone),
  };
}

// --- Faces ------------------------------------------------------------------------------------

const KIND_ROTATION: readonly CardKind[] = [
  CARD_KINDS.WORD_TO_MEANING,
  CARD_KINDS.MEANING_TO_WORD,
  CARD_KINDS.CLOZE,
  CARD_KINDS.LISTENING,
];

export type SentenceParts = { before: string; match: string; after: string };

/** Splits a sentence around the word, ignoring case; null when the word is not in it. */
export function splitAroundWord(sentence: string, word: string): SentenceParts | null {
  if (!word) return null;
  const at = sentence.toLowerCase().indexOf(word.toLowerCase());
  if (at < 0) return null;
  return {
    before: sentence.slice(0, at),
    match: sentence.slice(at, at + word.length),
    after: sentence.slice(at + word.length),
  };
}

/** The first saved sentence that contains the word (as saved, else its base form). */
export function clozeSentence(card: ReviewCard): { text: string; parts: SentenceParts } | null {
  for (const form of [card.surface, card.lemma]) {
    for (const source of card.sources) {
      const parts = splitAroundWord(source.text, form);
      if (parts) return { text: source.text, parts };
    }
  }
  return null;
}

/**
 * New cards always ask word → meaning; after that the kind rotates with the number of answers, so a
 * card is met from several sides. A kind the card or the browser cannot serve falls back to a plain one.
 */
export function cardKindFor(card: ReviewCard, canSpeak: boolean): CardKind {
  if (card.reps === 0) return CARD_KINDS.WORD_TO_MEANING;
  const kind = KIND_ROTATION[card.reps % KIND_ROTATION.length] ?? CARD_KINDS.WORD_TO_MEANING;
  if (kind === CARD_KINDS.CLOZE && !clozeSentence(card)) return CARD_KINDS.MEANING_TO_WORD;
  if (kind === CARD_KINDS.LISTENING && !canSpeak) return CARD_KINDS.MEANING_TO_WORD;
  return kind;
}

const COMBINING_MARKS = /\p{M}/gu;
const WHITESPACE = /\s+/g;

/** Lower case, no accents (Vietnamese đ included), single spaces: what "same answer" means for typing. */
export function normalizeAnswer(value: string): string {
  return value
    .normalize("NFD")
    .replace(COMBINING_MARKS, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(WHITESPACE, " ")
    .trim();
}

export function isTypedAnswerRight(typed: string, card: ReviewCard): boolean {
  const answer = normalizeAnswer(typed);
  return (
    answer.length > 0 && (answer === normalizeAnswer(card.surface) || answer === normalizeAnswer(card.lemma))
  );
}

export type IntervalLabel = { unit: (typeof INTERVAL_UNITS)[keyof typeof INTERVAL_UNITS]; value: number };

/** An interval in the unit a person would say it in, never less than one. */
export function intervalLabel(ms: number): IntervalLabel {
  const minutes = Math.max(1, Math.round(ms / MS_PER_MINUTE));
  if (ms < MS_PER_HOUR) return { unit: INTERVAL_UNITS.MINUTE, value: minutes };
  if (ms < MS_PER_DAY) return { unit: INTERVAL_UNITS.HOUR, value: Math.round(ms / MS_PER_HOUR) };
  const days = Math.round(ms / MS_PER_DAY);
  if (days < DAYS_PER_MONTH) return { unit: INTERVAL_UNITS.DAY, value: days };
  if (days < DAYS_PER_YEAR) return { unit: INTERVAL_UNITS.MONTH, value: Math.round(days / DAYS_PER_MONTH) };
  return { unit: INTERVAL_UNITS.YEAR, value: Math.round(days / DAYS_PER_YEAR) };
}
