import { del, get, post, put } from "@/shared/api/http";
import type { components, operations } from "@/shared/api/generated/openapi";
import { HTTP_HEADERS } from "@/shared/constants/http";

type Schemas = components["schemas"];
export type WireReviewCard = Schemas["ReviewCardView"];
export type WireReviewQueue = Schemas["ReviewQueueView"];
export type WireReviewAnswer = Schemas["ReviewAnswerView"];
export type WireReviewSettings = Schemas["ReviewSettingsView"];
export type WireCardDetail = Schemas["ReviewCardDetailView"];
export type WireCardPage = Schemas["ReviewCardPage"];
export type WireCardTotals = Schemas["ReviewCardTotalsView"];
export type WireTopics = Schemas["TopicsView"];
export type WireDeck = Schemas["DeckView"];
export type WireForecastDay = Schemas["ForecastDayView"];
export type WireReviewProgress = Schemas["ReviewProgressView"];
export type WireReviewDay = Schemas["ReviewDayView"];
export type WireDayAnswer = Schemas["ReviewDayAnswerView"];
export type WireDayAnswerPage = Schemas["ReviewDayAnswerPage"];
export type WireVideoSaved = Schemas["VideoSavedView"];
export type WireRating = Schemas["AnswerReviewCardRequest"]["rating"];
export type WireCardState = WireReviewCard["state"];
export type WireTopic = Schemas["TopicView"]["topic"];
export type WireCardAction = Schemas["ApplyCardActionRequest"]["action"];
export type SaveWordBody = Schemas["SaveWordRequest"];
export type SaveSentenceBody = Schemas["SaveSentenceRequest"];
export type CardListQuery = NonNullable<operations["listReviewCards"]["parameters"]["query"]>;
export type QueueQuery = NonNullable<operations["reviewQueue"]["parameters"]["query"]>;

export const REVIEW_PATHS = {
  QUEUE: "/api/review/queue",
  ANSWERS: "/api/review/answers",
  UNDO: "/api/review/answers/:clientReviewId/undo",
  SETTINGS: "/api/review/settings",
  WORDS: "/api/review/words",
  WORD_SOURCE: "/api/review/cards/:cardId/sources/:sourceId",
  SENTENCES: "/api/review/sentences",
  SENTENCE: "/api/review/sentences/:cardId",
  VIDEO_SAVED: "/api/review/videos/:videoId/saved",
  CARDS: "/api/review/cards",
  CARD: "/api/review/cards/:id",
  CARD_CHECK: "/api/review/cards/:id/check",
  CARD_TOTALS: "/api/review/cards/totals",
  CARD_ACTIONS: "/api/review/cards/actions",
  CARD_TOPIC: "/api/review/cards/topic",
  TOPICS: "/api/review/topics",
  DECKS: "/api/review/decks",
  FORECAST: "/api/review/forecast",
  PROGRESS: "/api/review/progress",
  DAYS: "/api/review/days",
  DAY_ANSWERS: "/api/review/days/:date/answers",
  DAY_DUE: "/api/review/days/:date/due",
} as const;

const ifMatch = (version: number) => ({ [HTTP_HEADERS.IF_MATCH]: `"${version}"` });

/** The learner's review on the backend: cards, answers, settings and the home's figures. */
export const reviewApi = {
  queue: (query: QueueQuery, signal?: AbortSignal) =>
    get<WireReviewQueue>(REVIEW_PATHS.QUEUE, { params: query, signal }),
  /** The client's id makes a resend of the same answer land once; a stale version is a 409. */
  answer: (body: Schemas["AnswerReviewCardRequest"]) => post<WireReviewAnswer>(REVIEW_PATHS.ANSWERS, body),
  /** Marks a typed flashcard answer; nothing is stored, the rating that follows is the answer. */
  check: (id: string, typed: string, signal?: AbortSignal) =>
    post<Schemas["TypedAnswerCheckView"]>(REVIEW_PATHS.CARD_CHECK, { typed }, { pathParams: { id }, signal }),
  undo: (clientReviewId: string) =>
    post<WireReviewCard>(REVIEW_PATHS.UNDO, undefined, { pathParams: { clientReviewId } }),
  settings: (signal?: AbortSignal) => get<WireReviewSettings>(REVIEW_PATHS.SETTINGS, { signal }),
  saveSettings: (body: Schemas["UpdateReviewSettingsRequest"], version: number) =>
    put<WireReviewSettings>(REVIEW_PATHS.SETTINGS, body, { headers: ifMatch(version) }),
  saveWord: (body: SaveWordBody) => post<WireReviewCard>(REVIEW_PATHS.WORDS, body),
  removeWordSource: (cardId: string, sourceId: string) =>
    del<undefined>(REVIEW_PATHS.WORD_SOURCE, { pathParams: { cardId, sourceId } }),
  saveSentence: (body: SaveSentenceBody) => post<WireReviewCard>(REVIEW_PATHS.SENTENCES, body),
  removeSentence: (cardId: string) => del<undefined>(REVIEW_PATHS.SENTENCE, { pathParams: { cardId } }),
  videoSaved: (videoId: string, signal?: AbortSignal) =>
    get<WireVideoSaved>(REVIEW_PATHS.VIDEO_SAVED, { pathParams: { videoId }, signal }),
  cards: (query: CardListQuery, signal?: AbortSignal) =>
    get<WireCardPage>(REVIEW_PATHS.CARDS, { params: query, signal }),
  card: (id: string, signal?: AbortSignal) =>
    get<WireCardDetail>(REVIEW_PATHS.CARD, { pathParams: { id }, signal }),
  editCard: (id: string, body: Schemas["UpdateReviewCardRequest"], version: number) =>
    put<WireReviewCard>(REVIEW_PATHS.CARD, body, { pathParams: { id }, headers: ifMatch(version) }),
  totals: (signal?: AbortSignal) => get<WireCardTotals>(REVIEW_PATHS.CARD_TOTALS, { signal }),
  act: (cardIds: readonly string[], action: WireCardAction) =>
    post<Schemas["CardsChangedView"]>(REVIEW_PATHS.CARD_ACTIONS, { cardIds: [...cardIds], action }),
  setTopic: (cardIds: readonly string[], topic: WireTopic | null) =>
    put<Schemas["CardsChangedView"]>(REVIEW_PATHS.CARD_TOPIC, {
      cardIds: [...cardIds],
      ...(topic ? { topic } : {}),
    }),
  topics: (language: string | undefined, signal?: AbortSignal) =>
    get<WireTopics>(REVIEW_PATHS.TOPICS, { params: { language }, signal }),
  decks: (signal?: AbortSignal) => get<WireDeck[]>(REVIEW_PATHS.DECKS, { signal }),
  forecast: (days: number, signal?: AbortSignal) =>
    get<WireForecastDay[]>(REVIEW_PATHS.FORECAST, { params: { days }, signal }),
  progress: (signal?: AbortSignal) => get<WireReviewProgress>(REVIEW_PATHS.PROGRESS, { signal }),
  days: (month: string, signal?: AbortSignal) =>
    get<WireReviewDay[]>(REVIEW_PATHS.DAYS, { params: { month }, signal }),
  dayAnswers: (date: string, page: { first: number; after?: string }, signal?: AbortSignal) =>
    get<WireDayAnswerPage>(REVIEW_PATHS.DAY_ANSWERS, { pathParams: { date }, params: page, signal }),
  dayDue: (date: string, page: { first: number; after?: string }, signal?: AbortSignal) =>
    get<WireCardPage>(REVIEW_PATHS.DAY_DUE, { pathParams: { date }, params: page, signal }),
};
