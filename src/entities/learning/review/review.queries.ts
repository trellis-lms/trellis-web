"use client";

import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { useIsRouteOpen } from "@/entities/appConfig/appConfig.queries";
import { useCallback } from "react";
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useMe } from "@/entities/auth/auth.queries";
import {
  reviewApi,
  type CardListQuery,
  type QueueQuery,
  type SaveSentenceBody,
  type SaveWordBody,
  type WireCardAction,
  type WireTopic,
} from "./review.api";
import { DAY_LIST_PAGE_SIZE, FORECAST_DAYS, NO_BATCH } from "./review.constants";

const QUEUE_SEGMENT = "queue";

/** Keys per signed-in learner, so a second account on the same tab never reads the first one's cards. */
export const reviewKeys = {
  all: ["review"] as const,
  learner: (userId: string) => [...reviewKeys.all, userId] as const,
  queue: (userId: string, query: QueueQuery, batch: number) =>
    [...reviewKeys.learner(userId), QUEUE_SEGMENT, query, batch] as const,
  today: (userId: string) => [...reviewKeys.learner(userId), "today"] as const,
  settings: (userId: string) => [...reviewKeys.learner(userId), "settings"] as const,
  cards: (userId: string, query: CardListQuery) => [...reviewKeys.learner(userId), "cards", query] as const,
  card: (userId: string, id: string) => [...reviewKeys.learner(userId), "card", id] as const,
  totals: (userId: string) => [...reviewKeys.learner(userId), "totals"] as const,
  topics: (userId: string, language: string | undefined) =>
    [...reviewKeys.learner(userId), "topics", language ?? ""] as const,
  decks: (userId: string) => [...reviewKeys.learner(userId), "decks"] as const,
  forecast: (userId: string, days: number) => [...reviewKeys.learner(userId), "forecast", days] as const,
  progress: (userId: string) => [...reviewKeys.learner(userId), "progress"] as const,
  days: (userId: string, month: string) => [...reviewKeys.learner(userId), "days", month] as const,
  dayAnswers: (userId: string, day: string) => [...reviewKeys.learner(userId), "dayAnswers", day] as const,
  dayDue: (userId: string, day: string) => [...reviewKeys.learner(userId), "dayDue", day] as const,
  videoSaved: (userId: string, videoId: string) => [...reviewKeys.learner(userId), "video", videoId] as const,
};

function useLearnerKey(): string {
  return useMe().data?.id ?? "";
}

/**
 * Everything a card change can move: lists, counts, the home's figures and the saved marks of videos.
 * A running session's queue is left alone; it is read once per batch.
 */
export function useInvalidateReview() {
  const queryClient = useQueryClient();
  const userId = useLearnerKey();
  return () =>
    queryClient.invalidateQueries({
      queryKey: reviewKeys.learner(userId),
      predicate: (query) => query.queryKey[2] !== QUEUE_SEGMENT,
    });
}

/**
 * After the study day itself moves. A read still on its way was counted the old way and would be
 * kept by a plain invalidation, so it is cancelled first.
 */
export function useRestartReview() {
  const queryClient = useQueryClient();
  const userId = useLearnerKey();
  return useCallback(async () => {
    const filters = {
      queryKey: reviewKeys.learner(userId),
      predicate: (query: { queryKey: readonly unknown[] }) => query.queryKey[2] !== QUEUE_SEGMENT,
    };
    await queryClient.cancelQueries(filters);
    await queryClient.invalidateQueries(filters);
  }, [queryClient, userId]);
}

/** For what moves the study streak without touching a card, such as practising a video sentence. */
export function useInvalidateReviewProgress() {
  const queryClient = useQueryClient();
  const userId = useLearnerKey();
  return useCallback(
    () => queryClient.invalidateQueries({ queryKey: reviewKeys.progress(userId) }),
    [queryClient, userId],
  );
}

/**
 * One batch of the queue, read once: it is answered from what was read, so it is never refetched
 * behind the learner. `batch` counts the batches of a session; the next one is a new read.
 */
export function useReviewQueue(query: QueueQuery, batch: number) {
  const userId = useLearnerKey();
  return useQuery({
    queryKey: reviewKeys.queue(userId, query, batch),
    queryFn: ({ signal }) => reviewApi.queue(query, signal),
    enabled: Boolean(userId) && batch !== NO_BATCH,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/**
 * What waits today, for the screens that show its counts. Kept apart from a session's batches, so a
 * card that is paused or deleted moves these figures and leaves a running session alone.
 */
export function useReviewToday() {
  const userId = useLearnerKey();
  return useQuery({
    queryKey: reviewKeys.today(userId),
    queryFn: ({ signal }) => reviewApi.queue({}, signal),
    enabled: Boolean(userId),
  });
}

export function useReviewSettings() {
  const userId = useLearnerKey();
  return useQuery({
    queryKey: reviewKeys.settings(userId),
    queryFn: ({ signal }) => reviewApi.settings(signal),
    enabled: Boolean(userId),
  });
}

export function useSaveReviewSettings() {
  const invalidate = useInvalidateReview();
  return useMutation({
    mutationFn: ({
      automatic,
      perDay,
      dailyGoalMinutes,
      version,
    }: {
      automatic: boolean;
      perDay: number;
      dailyGoalMinutes: number | undefined;
      version: number;
    }) =>
      reviewApi.saveSettings(
        { sentenceCardsAutomatic: automatic, sentenceCardsPerDay: perDay, dailyGoalMinutes },
        version,
      ),
    onSettled: invalidate,
  });
}

export function useReviewCards(query: Omit<CardListQuery, "after">) {
  const userId = useLearnerKey();
  return useInfiniteQuery({
    queryKey: reviewKeys.cards(userId, query),
    queryFn: ({ signal, pageParam }) => reviewApi.cards({ ...query, after: pageParam }, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.nextCursor : undefined),
    enabled: Boolean(userId),
    placeholderData: keepPreviousData,
  });
}

export function useReviewCard(id: string) {
  const userId = useLearnerKey();
  return useQuery({
    queryKey: reviewKeys.card(userId, id),
    queryFn: ({ signal }) => reviewApi.card(id, signal),
    enabled: Boolean(userId),
  });
}

export function useReviewTotals(isEnabled = true) {
  const userId = useLearnerKey();
  const isOpen = useIsRouteOpen(LEARNING_ROUTES.review);
  return useQuery({
    queryKey: reviewKeys.totals(userId),
    queryFn: ({ signal }) => reviewApi.totals(signal),
    enabled: Boolean(userId) && isEnabled && isOpen,
  });
}

export function useReviewTopics(language?: string) {
  const userId = useLearnerKey();
  return useQuery({
    queryKey: reviewKeys.topics(userId, language),
    queryFn: ({ signal }) => reviewApi.topics(language, signal),
    enabled: Boolean(userId),
  });
}

export function useReviewDecks() {
  const userId = useLearnerKey();
  return useQuery({
    queryKey: reviewKeys.decks(userId),
    queryFn: ({ signal }) => reviewApi.decks(signal),
    enabled: Boolean(userId),
  });
}

export function useReviewForecast(days: number = FORECAST_DAYS, isEnabled = true) {
  const userId = useLearnerKey();
  return useQuery({
    queryKey: reviewKeys.forecast(userId, days),
    queryFn: ({ signal }) => reviewApi.forecast(days, signal),
    enabled: Boolean(userId) && isEnabled,
  });
}

/** The streak, the 30-day recall and the minutes today's cards will take. */
export function useReviewProgress(isEnabled = true) {
  const userId = useLearnerKey();
  // Also read from the practice screens, which stay open while My learning is off.
  const isOpen = useIsRouteOpen(LEARNING_ROUTES.review);
  return useQuery({
    queryKey: reviewKeys.progress(userId),
    queryFn: ({ signal }) => reviewApi.progress(signal),
    enabled: Boolean(userId) && isEnabled && isOpen,
  });
}

/** Every study day of one month (`YYYY-MM`). */
export function useReviewDays(month: string) {
  const userId = useLearnerKey();
  return useQuery({
    queryKey: reviewKeys.days(userId, month),
    queryFn: ({ signal }) => reviewApi.days(month, signal),
    enabled: Boolean(userId),
  });
}

export function useReviewDayAnswers(day: string, isEnabled: boolean) {
  const userId = useLearnerKey();
  return useInfiniteQuery({
    queryKey: reviewKeys.dayAnswers(userId, day),
    queryFn: ({ signal, pageParam }) =>
      reviewApi.dayAnswers(day, { first: DAY_LIST_PAGE_SIZE, after: pageParam }, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.nextCursor : undefined),
    enabled: Boolean(userId) && isEnabled,
  });
}

export function useReviewDayDue(day: string, isEnabled: boolean) {
  const userId = useLearnerKey();
  return useInfiniteQuery({
    queryKey: reviewKeys.dayDue(userId, day),
    queryFn: ({ signal, pageParam }) =>
      reviewApi.dayDue(day, { first: DAY_LIST_PAGE_SIZE, after: pageParam }, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.nextCursor : undefined),
    enabled: Boolean(userId) && isEnabled,
  });
}

/** What the learner saved from one video: the marks on its words and its sentence cards. */
export function useVideoSaved(videoId: string, isEnabled = true) {
  const userId = useLearnerKey();
  // What a video saves are review cards, closed with the review screens.
  const isOpen = useIsRouteOpen(LEARNING_ROUTES.review);
  return useQuery({
    queryKey: reviewKeys.videoSaved(userId, videoId),
    queryFn: ({ signal }) => reviewApi.videoSaved(videoId, signal),
    enabled: Boolean(userId) && isEnabled && isOpen,
  });
}

export function useEditReviewCard() {
  const invalidate = useInvalidateReview();
  return useMutation({
    mutationFn: ({
      id,
      meaning,
      note,
      version,
    }: {
      id: string;
      meaning: string;
      note: string;
      version: number;
    }) => reviewApi.editCard(id, { meaning, note }, version),
    onSettled: invalidate,
  });
}

export function useCardAction() {
  const invalidate = useInvalidateReview();
  return useMutation({
    mutationFn: ({ cardIds, action }: { cardIds: readonly string[]; action: WireCardAction }) =>
      reviewApi.act(cardIds, action),
    onSettled: invalidate,
  });
}

export function useSetCardTopic() {
  const invalidate = useInvalidateReview();
  return useMutation({
    mutationFn: ({ cardIds, topic }: { cardIds: readonly string[]; topic: WireTopic | null }) =>
      reviewApi.setTopic(cardIds, topic),
    onSettled: invalidate,
  });
}

export function useSaveWord() {
  const invalidate = useInvalidateReview();
  return useMutation({ mutationFn: (body: SaveWordBody) => reviewApi.saveWord(body), onSettled: invalidate });
}

export function useRemoveWordSource() {
  const invalidate = useInvalidateReview();
  return useMutation({
    mutationFn: ({ cardId, sourceId }: { cardId: string; sourceId: string }) =>
      reviewApi.removeWordSource(cardId, sourceId),
    onSettled: invalidate,
  });
}

export function useSaveSentence() {
  const invalidate = useInvalidateReview();
  return useMutation({
    mutationFn: (body: SaveSentenceBody) => reviewApi.saveSentence(body),
    onSettled: invalidate,
  });
}

export function useRemoveSentence() {
  const invalidate = useInvalidateReview();
  return useMutation({
    mutationFn: (cardId: string) => reviewApi.removeSentence(cardId),
    onSettled: invalidate,
  });
}
