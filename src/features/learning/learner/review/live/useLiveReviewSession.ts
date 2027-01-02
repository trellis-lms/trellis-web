"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  FORECAST_DAYS,
  LEARN_AHEAD_MINUTES,
  MS_PER_MINUTE,
  NO_BATCH,
  REVIEW_ERROR_CODES,
  REVIEW_RATINGS,
  REVIEW_STATES,
  TYPED_ANSWER_RESULTS,
  type TypedAnswerResult,
} from "@/entities/learning/review/review.constants";
import { reviewApi, type QueueQuery, type WireReviewCard } from "@/entities/learning/review/review.api";
import {
  toPreviews,
  toReviewCard,
  toWireRating,
  toWireTopic,
} from "@/entities/learning/review/review.mappers";
import {
  useInvalidateReview,
  useReviewForecast,
  useReviewProgress,
  useReviewQueue,
} from "@/entities/learning/review/review.queries";
import { studyDayStart } from "@/entities/learning/review/review.selectors";
import type { BatchSummary, ReviewRating, ReviewState } from "@/entities/learning/review/review.types";
import { videoPracticeHistoryApi } from "@/entities/learning/videoStudy/practice/videoPractice.api";
import {
  practiceAnswerBody,
  selfRatedFields,
  typedFields,
} from "@/entities/learning/videoStudy/practice/videoPractice.utils";
import { PRACTICE_CONTEXTS } from "@/entities/learning/videoStudy/videoStudy.constants";
import type {
  CheckAnswer,
  ExerciseOutcome,
  ExerciseResult,
} from "@/entities/learning/videoPractice/videoPractice.types";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useCheckRequest } from "@/shared/hooks/useCheckRequest";
import { randomId } from "@/shared/lib/id";
import { viewerTimeZone } from "@/shared/lib/timeZone";
import { MAX_ANSWER_MS, RATING_ORDER, sentenceRatings } from "../session/reviewSession.constants";
import type { SessionModel, SessionScope } from "../session/reviewSession.types";

const SESSION_PREFIX = "review-";
const PRACTICE_PREFIX = "review-practice-";

const TYPED_RESULTS = {
  RIGHT: TYPED_ANSWER_RESULTS.RIGHT,
  NEAR: TYPED_ANSWER_RESULTS.NEAR,
  WRONG: TYPED_ANSWER_RESULTS.WRONG,
} as const;

type Answered = { rating: ReviewRating; stateBefore: ReviewState; durationMs: number };

type LiveState = {
  /** Which batch of the session the queue was read from. */
  batch: number;
  loaded: number;
  queue: string[];
  started: string[];
  cards: Record<string, WireReviewCard>;
  answered: Answered[];
  serial: number;
  revealed: boolean;
  typed: string;
  typedResult: TypedAnswerResult | null;
  outcome: ExerciseOutcome | null;
  shownAt: number;
  last: { clientReviewId: string; queueBefore: string[]; cameBack: boolean } | null;
  notice: string | null;
  busy: boolean;
};

function emptyState(batch: number): LiveState {
  return {
    batch,
    loaded: NO_BATCH,
    queue: [],
    started: [],
    cards: {},
    answered: [],
    serial: 0,
    revealed: false,
    typed: "",
    typedResult: null,
    outcome: null,
    shownAt: Date.now(),
    last: null,
    notice: null,
    busy: false,
  };
}

const codeOf = (error: unknown) => (error instanceof ApiError ? error.code : null);

/** A card the scheduler wants again within the learn-ahead window comes back at the end of the batch. */
function comesBack(card: WireReviewCard, now: number): boolean {
  const state = toReviewCard(card).state;
  return (
    (state === REVIEW_STATES.LEARNING || state === REVIEW_STATES.RELEARNING) &&
    Date.parse(card.dueAt) - now <= LEARN_AHEAD_MINUTES * MS_PER_MINUTE
  );
}

function toQuery(scope: SessionScope): QueueQuery {
  return {
    ...(scope.deckId ? { deck: scope.deckId } : {}),
    ...(scope.topic ? { topic: toWireTopic(scope.topic) } : {}),
    ...(scope.language ? { language: scope.language } : {}),
    ...(scope.extraNew ? { extraNew: true } : {}),
  };
}

const WHOLE_DAY: QueueQuery = {};

/**
 * One review session on the backend. The server schedules every answer and gives the buttons'
 * intervals with the batch; the client keeps the order of the batch ("Again" comes back at the end).
 * An answer keeps its client id until it is acknowledged, so a resend after a lost reply is stored
 * once; a card answered meanwhile on another device is read again and the learner is told.
 */
export function useLiveReviewSession(scope: SessionScope): SessionModel {
  const t = useTranslations("learnerReview.live"),
    tRoot = useTranslations();
  const invalidate = useInvalidateReview();
  // Random, not useId: that repeats on the next visit, and a repeated client id reads as a retry.
  const [sessionId] = useState(() => randomId(SESSION_PREFIX));
  const [state, setState] = useState(() => emptyState(0));
  const query = toQuery(scope);
  const queue = useReviewQueue(query, state.batch);
  const isScoped = Boolean(scope.deckId || scope.topic || scope.language);
  const finished = state.loaded === state.batch && state.queue.length === 0 && state.answered.length > 0;
  const isEmpty = state.loaded === state.batch && state.queue.length === 0 && state.answered.length === 0;
  // What waits after this batch, read only once it is done: the next batch, and the rest of the day.
  const next = useReviewQueue({ ...query, extraNew: false }, finished ? state.batch + 1 : NO_BATCH);
  const rest = useReviewQueue(WHOLE_DAY, (finished || isEmpty) && isScoped ? state.batch + 1 : NO_BATCH);

  const progress = useReviewProgress(finished);
  // A streak read before the last answer may miss today, so it waits for the read that follows it.
  const streak = progress.data && progress.dataUpdatedAt >= state.shownAt ? progress.data.streak : 0;

  // The next card may be one of this batch or any other: the forecast knows the others by their day.
  const forecast = useReviewForecast(FORECAST_DAYS, finished);
  const nextDay = forecast.data?.find((entry) => entry.count > 0 && entry.day > (queue.data?.studyDay ?? ""));
  const nextDue = [
    ...Object.values(state.cards).map((item) => Date.parse(item.dueAt)),
    ...(nextDay ? [Date.parse(studyDayStart(nextDay.day, viewerTimeZone()))] : []),
  ].toSorted((a, b) => a - b)[0];

  // A new batch arrived: adopt it. Setting state while rendering is React's way to reset on new data.
  if (queue.data && state.loaded !== state.batch) {
    const ids = queue.data.batch.map((card) => card.id);
    setState({
      ...state,
      loaded: state.batch,
      queue: ids,
      started: ids,
      cards: Object.fromEntries(queue.data.batch.map((card) => [card.id, card])),
      // When the batch arrived: the first card is on screen from then.
      shownAt: queue.dataUpdatedAt,
    });
  }

  const wire = state.queue[0] ? state.cards[state.queue[0]] : undefined;
  const card = wire ? toReviewCard(wire) : undefined;
  const previews = wire ? toPreviews(wire) : null;
  const ratings = card?.sentence ? sentenceRatings(state.outcome) : RATING_ORDER;
  const typedCheck = useCheckRequest(`${state.serial}:${state.typed}`);

  async function reveal(typed?: string) {
    if (!wire || state.revealed) return;
    if (!typed?.trim()) {
      typedCheck.cancel();
      setState({ ...state, revealed: true, typed: typed ?? state.typed, typedResult: null });
      return;
    }
    const checked = await typedCheck.run(({ signal }) => reviewApi.check(wire.id, typed, signal));
    if (!checked) return;
    // The card may have left the screen while its answer was being checked.
    setState((previous) =>
      previous.serial === state.serial && previous.queue[0] === wire.id
        ? { ...previous, revealed: true, typed, typedResult: TYPED_RESULTS[checked.result] }
        : previous,
    );
  }

  function lineOf(asked: WireReviewCard & { sentence: NonNullable<WireReviewCard["sentence"]> }) {
    return {
      videoId: asked.sentence.videoId,
      transcriptId: asked.sentence.transcriptId,
      reviewCardId: asked.id,
      language: asked.language,
      text: asked.surface,
      startMs: asked.sentence.startMs,
      endMs: asked.sentence.endMs,
    };
  }

  const checkSentence: CheckAnswer = async (answer, { signal, idempotencyKey }) => {
    if (!wire?.sentence) return null;
    const line = lineOf({ ...wire, sentence: wire.sentence });
    const body = practiceAnswerBody(line, typedFields(answer), PRACTICE_CONTEXTS.REVIEW);
    const saved = await videoPracticeHistoryApi.record(body, idempotencyKey, { signal });
    return saved.grading;
  };

  function setTyped(typed: string) {
    setState((previous) => ({ ...previous, typed }));
  }

  /** A sentence card's exercise is a practice answer in review; what it came to limits the rating. */
  function answerSentence(result: ExerciseResult) {
    if (!wire?.sentence || state.revealed) return;
    // A typed answer was sent when it was checked.
    const fields = selfRatedFields(result);
    if (fields) {
      const line = lineOf({ ...wire, sentence: wire.sentence });
      void videoPracticeHistoryApi
        .record(practiceAnswerBody(line, fields, PRACTICE_CONTEXTS.REVIEW), randomId(PRACTICE_PREFIX))
        // The rating is what schedules the card; a lost practice answer only misses the history.
        .catch(() => undefined);
    }
    setState({ ...state, revealed: true, outcome: result.outcome, notice: null });
  }

  async function reload(cardId: string, notice: string) {
    try {
      const fresh = (await reviewApi.card(cardId)).card;
      setState((previous) => {
        const stillDue =
          fresh.state !== "SUSPENDED" &&
          Date.parse(fresh.dueAt) - Date.now() <= LEARN_AHEAD_MINUTES * MS_PER_MINUTE;
        return {
          ...previous,
          cards: { ...previous.cards, [cardId]: fresh },
          queue: stillDue ? previous.queue : previous.queue.filter((id) => id !== cardId),
          revealed: false,
          typed: "",
          typedResult: null,
          outcome: null,
          shownAt: Date.now(),
          notice,
          busy: false,
        };
      });
    } catch {
      setState((previous) => ({
        ...previous,
        queue: previous.queue.filter((id) => id !== cardId),
        notice: t("gone"),
        busy: false,
      }));
    }
  }

  function rate(rating: ReviewRating) {
    if (!wire || !previews || !state.revealed || state.busy || !ratings.includes(rating)) return;
    // The server takes 1 to 64 letters, digits, "-" or "_" as the id.
    const clientReviewId = `${sessionId}-${state.serial}`;
    const durationMs = Math.min(Date.now() - state.shownAt, MAX_ANSWER_MS);
    const before = toReviewCard(wire).state;
    setState({ ...state, busy: true, notice: null });
    reviewApi
      .answer({
        cardId: wire.id,
        clientReviewId,
        rating: toWireRating(rating),
        expectedVersion: wire.version,
        durationMs,
      })
      .then((answered) => {
        const again = comesBack(answered.card, Date.now());
        setState((previous) => {
          const rest = previous.queue.slice(1);
          return {
            ...previous,
            cards: { ...previous.cards, [wire.id]: answered.card },
            queue: again ? [...rest, wire.id] : rest,
            answered: [...previous.answered, { rating, stateBefore: before, durationMs }],
            serial: previous.serial + 1,
            revealed: false,
            typed: "",
            typedResult: null,
            outcome: null,
            shownAt: Date.now(),
            last: { clientReviewId, queueBefore: previous.queue, cameBack: again },
            busy: false,
          };
        });
        void invalidate();
      })
      .catch((error: unknown) => {
        const code = codeOf(error);
        if (code === REVIEW_ERROR_CODES.CARD_CHANGED) void reload(wire.id, t("changed"));
        else if (code === REVIEW_ERROR_CODES.CARD_NOT_FOUND) void reload(wire.id, t("gone"));
        else setState((previous) => ({ ...previous, notice: t("answerFailed"), busy: false }));
      });
  }

  function undo() {
    const last = state.last;
    if (!last || state.busy) return;
    setState({ ...state, busy: true, notice: null });
    reviewApi
      .undo(last.clientReviewId)
      .then((restored) => {
        setState((previous) => ({
          ...previous,
          cards: { ...previous.cards, [restored.id]: restored },
          queue: last.queueBefore,
          answered: previous.answered.slice(0, -1),
          revealed: false,
          typed: "",
          typedResult: null,
          outcome: null,
          shownAt: Date.now(),
          last: null,
          busy: false,
        }));
        void invalidate();
      })
      .catch((error: unknown) => {
        const refused = codeOf(error) === REVIEW_ERROR_CODES.UNDO_REFUSED;
        setState((previous) => ({
          ...previous,
          last: refused ? null : previous.last,
          notice: refused ? t("undoRefused") : t("undoFailed"),
          busy: false,
        }));
      });
  }

  function nextBatch() {
    setState({ ...emptyState(state.batch + 1), serial: state.serial });
  }

  const summary: BatchSummary | null = finished ? summaryOf(state.answered, streak, nextDue) : null;

  return {
    state: {
      serial: state.serial,
      revealed: state.revealed,
      typed: state.typed,
      typedResult: state.typedResult,
      outcome: state.outcome,
      last: state.last,
      error: null,
    },
    card,
    previews,
    ratings,
    done: state.started.filter((id) => !state.queue.includes(id)).length,
    total: state.started.length,
    empty: isEmpty,
    summary,
    moreToday: next.data?.batch.length ?? 0,
    moreElsewhere: rest.data?.batch.length ?? 0,
    now: new Date(state.shownAt).toISOString(),
    failure:
      queue.isError && !queue.data
        ? {
            title: t("loadFailed"),
            description: getApiErrorMessage(queue.error, tRoot),
            retryLabel: t("retry"),
            onRetry: () => void queue.refetch(),
          }
        : null,
    notice: state.notice,
    isBusy: queue.isPending || state.loaded !== state.batch,
    reveal: (typed?: string) => void reveal(typed),
    isChecking: typedCheck.isChecking,
    checkSentence,
    setTyped,
    rate,
    answerSentence,
    undo,
    nextBatch,
  };
}

/** What the batch came to. */
function summaryOf(answered: readonly Answered[], streak: number, nextDue: number | undefined): BatchSummary {
  const reviews = answered.filter((item) => item.stateBefore === REVIEW_STATES.REVIEW);
  const remembered = reviews.filter(
    (item) => item.rating === REVIEW_RATINGS.GOOD || item.rating === REVIEW_RATINGS.EASY,
  );
  return {
    done: answered.length,
    again: answered.filter((item) => item.rating === REVIEW_RATINGS.AGAIN).length,
    durationMs: answered.reduce((total, item) => total + item.durationMs, 0),
    retention: reviews.length ? remembered.length / reviews.length : null,
    nextDue: nextDue === undefined ? null : new Date(nextDue).toISOString(),
    streak,
  };
}
