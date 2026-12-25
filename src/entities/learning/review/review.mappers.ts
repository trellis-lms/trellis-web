import type {
  CardListQuery,
  WireCardAction,
  WireCardDetail,
  WireCardState,
  WireCardTotals,
  WireDayAnswer,
  WireDeck,
  WireForecastDay,
  WireRating,
  WireReviewCard,
  WireReviewDay,
  WireReviewSettings,
  WireTopic,
} from "./review.api";
import {
  ALL_FILTER,
  DECK_KINDS,
  REVIEW_ACTIONS,
  REVIEW_CARD_TYPES,
  REVIEW_RATINGS,
  REVIEW_STATES,
  WORD_SORTS,
} from "./review.constants";
import { NO_TOPIC, TOPIC_CHOICES, WORD_TOPICS } from "./review.topics.constants";
import type {
  CalendarDay,
  CardSchedule,
  DayAnswer,
  DayDue,
  DeckKind,
  ReviewAction,
  ReviewCard,
  ReviewCardType,
  ReviewDeck,
  ReviewLog,
  ReviewRating,
  ReviewState,
  SentenceCardSettings,
  StateBucket,
  TopicChoice,
  WordFilter,
  WordSort,
  WordTopic,
} from "./review.types";
import { toReadingPiece } from "../videoStudy/videoStudy.mapping";

/*
 * The backend's review shapes turned into the ones the review screens already draw. The wire speaks
 * upper case; every map is keyed by the generated union, so a value the server adds breaks the build
 * here instead of reaching a screen as undefined.
 */

const MS_PER_SECOND = 1000;

const STATES: Record<WireCardState, ReviewState> = {
  NEW: REVIEW_STATES.NEW,
  LEARNING: REVIEW_STATES.LEARNING,
  REVIEW: REVIEW_STATES.REVIEW,
  RELEARNING: REVIEW_STATES.RELEARNING,
  SUSPENDED: REVIEW_STATES.SUSPENDED,
};
const WIRE_STATES = Object.fromEntries(Object.entries(STATES).map(([wire, app]) => [app, wire])) as Record<
  ReviewState,
  WireCardState
>;

const RATINGS: Record<WireRating, ReviewRating> = {
  AGAIN: REVIEW_RATINGS.AGAIN,
  HARD: REVIEW_RATINGS.HARD,
  GOOD: REVIEW_RATINGS.GOOD,
  EASY: REVIEW_RATINGS.EASY,
};
const WIRE_RATINGS = Object.fromEntries(Object.entries(RATINGS).map(([wire, app]) => [app, wire])) as Record<
  ReviewRating,
  WireRating
>;

const CARD_TYPES: Record<WireReviewCard["cardType"], ReviewCardType> = {
  WORD: REVIEW_CARD_TYPES.WORD,
  SENTENCE: REVIEW_CARD_TYPES.SENTENCE,
};
export const WIRE_CARD_TYPES = Object.fromEntries(
  Object.entries(CARD_TYPES).map(([wire, app]) => [app, wire]),
) as Record<ReviewCardType, WireReviewCard["cardType"]>;

const DECKS: Record<WireDeck["kind"], DeckKind> = {
  OWN: DECK_KINDS.OWN,
  VIDEO: DECK_KINDS.VIDEO,
  LESSON: DECK_KINDS.LESSON,
};

const TOPIC_CHOICE: Record<WireReviewCard["topicChoice"], TopicChoice> = {
  AUTOMATIC: TOPIC_CHOICES.AUTOMATIC,
  LEARNER: TOPIC_CHOICES.LEARNER,
};

const TOPICS: Record<WireTopic, WordTopic> = {
  FEELINGS: WORD_TOPICS.FEELINGS,
  CHARACTER: WORD_TOPICS.CHARACTER,
  PEOPLE: WORD_TOPICS.PEOPLE,
  HOME: WORD_TOPICS.HOME,
  FOOD: WORD_TOPICS.FOOD,
  CLOTHES: WORD_TOPICS.CLOTHES,
  HEALTH: WORD_TOPICS.HEALTH,
  SCHOOL: WORD_TOPICS.SCHOOL,
  WORK: WORD_TOPICS.WORK,
  MONEY: WORD_TOPICS.MONEY,
  TRAVEL: WORD_TOPICS.TRAVEL,
  NATURE: WORD_TOPICS.NATURE,
  ANIMALS: WORD_TOPICS.ANIMALS,
  ARTS: WORD_TOPICS.ARTS,
  SPORTS: WORD_TOPICS.SPORTS,
  TECHNOLOGY: WORD_TOPICS.TECHNOLOGY,
  LAW: WORD_TOPICS.LAW,
  CULTURE: WORD_TOPICS.CULTURE,
};
const WIRE_TOPICS = Object.fromEntries(Object.entries(TOPICS).map(([wire, app]) => [app, wire])) as Record<
  WordTopic,
  WireTopic
>;

const ACTIONS: Record<ReviewAction, WireCardAction> = {
  [REVIEW_ACTIONS.SUSPEND]: "SUSPEND",
  [REVIEW_ACTIONS.RESUME]: "RESUME",
  [REVIEW_ACTIONS.BURY]: "BURY",
  [REVIEW_ACTIONS.RESET]: "RESET",
  [REVIEW_ACTIONS.DELETE]: "DELETE",
};

export const toWireRating = (rating: ReviewRating): WireRating => WIRE_RATINGS[rating];
export const toWireState = (state: ReviewState): WireCardState => WIRE_STATES[state];
export const toWireTopic = (topic: WordTopic): WireTopic => WIRE_TOPICS[topic];
export const toWireAction = (action: ReviewAction): WireCardAction => ACTIONS[action];
export const toWordTopic = (topic: WireTopic): WordTopic => TOPICS[topic];

/** A card as the review screens draw it. Ids stay in links only; the screens never print them. */
export function toReviewCard(card: WireReviewCard): ReviewCard {
  return {
    id: card.id,
    learnerId: "",
    cardType: CARD_TYPES[card.cardType],
    state: STATES[card.state],
    due: card.dueAt,
    stability: card.stability,
    difficulty: card.difficulty,
    reps: card.reps,
    lapses: card.lapses,
    lastReviewedAt: card.lastReviewedAt ?? null,
    learningStep: card.learningStep,
    scheduledDays: card.scheduledDays,
    sentence: card.sentence
      ? {
          videoId: card.sentence.videoId,
          // A server card names its sentence by time and normalized text, not by a cue of a revision.
          transcriptRevision: 0,
          cueIndex: 0,
          startMs: card.sentence.startMs,
          endMs: card.sentence.endMs,
          textKey: card.lemma,
          videoTitle: card.sentence.videoTitle,
          transcriptId: card.sentence.transcriptId ?? null,
          isSpokenInVideo: card.sentence.spokenInVideo,
          readingPieces: card.sentence.readingPieces.map(toReadingPiece),
        }
      : null,
    pronunciation: card.pronunciation,
    surface: card.surface,
    lemma: card.lemma,
    meaning: card.meaning,
    partOfSpeech: card.partOfSpeech ? card.partOfSpeech.toLowerCase() : null,
    language: card.language,
    topic: card.topic ? TOPICS[card.topic] : null,
    topicChoice: TOPIC_CHOICE[card.topicChoice],
    topicSuggestions: card.topicSuggestions.map((topic) => TOPICS[topic]),
    deckId: card.deck.id,
    sources: card.sources.map((source) => ({
      text: source.sentence,
      lessonId: null,
      cueIndex: null,
      startSeconds: source.startMs / MS_PER_SECOND,
      video: { videoId: source.videoId, transcriptId: source.transcriptId ?? null, sourceId: source.id },
    })),
    note: card.note,
    createdAt: card.createdAt,
    resumeState: null,
    buriedUntil: card.buriedUntil ?? null,
    revision: card.version,
  };
}

/** The four buttons' next due times, as the server computed them for this card. */
export function toPreviews(card: WireReviewCard): Record<ReviewRating, CardSchedule> | null {
  const base = toReviewCard(card);
  const entries = card.previews.map(
    (preview) =>
      [
        RATINGS[preview.rating],
        { ...base, due: preview.dueAt, scheduledDays: preview.scheduledDays },
      ] as const,
  );
  const previews = Object.fromEntries(entries) as Partial<Record<ReviewRating, CardSchedule>>;
  const { again, hard, good, easy } = previews;
  return again && hard && good && easy ? { again, hard, good, easy } : null;
}

export function toReviewDeck(deck: WireDeck): ReviewDeck {
  return {
    id: deck.id,
    kind: DECKS[deck.kind],
    title: deck.title ?? null,
    due: deck.due,
    fresh: deck.fresh,
    total: deck.total,
  };
}

export const toDayDue = (day: WireForecastDay): DayDue => ({ day: day.day, count: day.count });

export const toCalendarDay = (day: WireReviewDay): CalendarDay => ({
  day: day.day,
  total: day.answers,
  byRating: day.ratings,
  minutes: day.minutes,
  due: day.due ?? null,
});

export const toDayAnswer = (answer: WireDayAnswer): DayAnswer => ({
  id: answer.clientReviewId,
  cardId: answer.cardId ?? null,
  word: answer.word,
  rating: RATINGS[answer.rating],
  reviewedAt: answer.reviewedAt,
});

export function toBuckets(totals: WireCardTotals): Record<StateBucket, number> {
  return {
    new: totals.newCards,
    learning: totals.learning,
    young: totals.young,
    mature: totals.mature,
    suspended: totals.suspended,
  };
}

export function toSentenceSettings(settings: WireReviewSettings): Omit<SentenceCardSettings, "learnerId"> {
  return {
    automatic: settings.sentenceCardsAutomatic,
    newPerDay: settings.sentenceCardsPerDay,
    dailyGoalMinutes: settings.dailyGoalMinutes,
  };
}

const SORTS: Record<WordSort, NonNullable<CardListQuery["sort"]>> = {
  [WORD_SORTS.DUE]: "DUE",
  [WORD_SORTS.ADDED]: "ADDED",
  [WORD_SORTS.LAPSES]: "LAPSES",
  [WORD_SORTS.NAME]: "NAME",
};
/** The list's "no topic" filter on the wire. */
const WIRE_NO_TOPIC = "NONE";

/** The word list's filter as the card list asks it; an empty part asks for everything. */
export function toCardListQuery(filter: WordFilter): Omit<CardListQuery, "first" | "after"> {
  const query = filter.query.trim();
  return {
    ...(query ? { q: query } : {}),
    ...(filter.state ? { state: toWireState(filter.state) } : {}),
    ...(filter.cardType ? { cardType: WIRE_CARD_TYPES[filter.cardType] } : {}),
    ...(filter.deckId && filter.deckId !== ALL_FILTER ? { deck: filter.deckId } : {}),
    ...(filter.topic ? { topic: filter.topic === NO_TOPIC ? WIRE_NO_TOPIC : toWireTopic(filter.topic) } : {}),
    ...(filter.language ? { language: filter.language } : {}),
    ...(filter.forgetfulOnly ? { forgetful: true } : {}),
    sort: SORTS[filter.sort],
  };
}

/**
 * The card's answers, oldest first, as the charts read them. The server keeps no copy of the card
 * before each answer, so a log here can show what happened but cannot be undone.
 */
export function toReviewLogs(detail: WireCardDetail): ReviewLog[] {
  return detail.history.map((entry, index) => ({
    clientReviewId: `${detail.card.id}:${entry.reviewedAt}:${index}`,
    learnerId: "",
    cardId: detail.card.id,
    cardType: CARD_TYPES[detail.card.cardType],
    word: detail.card.surface,
    stateBefore: STATES[entry.stateBefore],
    rating: RATINGS[entry.rating],
    reviewedAt: entry.reviewedAt,
    elapsedDays: 0,
    scheduledDays: entry.scheduledDays,
    dueAfter: entry.dueAfter,
    durationMs: entry.durationMs,
    algorithmVersion: "",
    before: null,
  }));
}
