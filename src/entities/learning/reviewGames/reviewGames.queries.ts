"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMe } from "@/entities/auth/auth.queries";
import { ApiError } from "@/shared/api/apiError";
import { HTTP_STATUS } from "@/shared/constants/http";
import { CHECK_TIMEOUT_MS } from "@/shared/hooks/useCheckRequest";
import { reviewGamesApi } from "./reviewGames.api";
import type { ReviewGameDeckWire, ReviewGameQuery, ReviewRunBody } from "./reviewGames.types";

/** Keys per signed-in learner, so a second account on the same tab never reads the first one's. */
export const reviewGameKeys = {
  all: ["reviewGames"] as const,
  lists: (userId: string) => [...reviewGameKeys.all, userId, "list"] as const,
  list: (userId: string, query: ReviewGameQuery) => [...reviewGameKeys.lists(userId), query] as const,
  deck: (userId: string, roundId: string) => [...reviewGameKeys.all, userId, "deck", roundId] as const,
};

/** Nothing of the round can be played any more, so the rows on screen are out of date. */
export const isGameGone = (error: unknown) => ApiError.is(error) && error.status === HTTP_STATUS.NOT_FOUND;

function useLearnerKey(): string {
  return useMe().data?.id ?? "";
}

export function useReviewGames(query: ReviewGameQuery) {
  const userId = useLearnerKey();
  return useQuery({
    queryKey: reviewGameKeys.list(userId, query),
    queryFn: ({ signal }) => reviewGamesApi.list(query, signal),
    // The page stays while the next one is read.
    placeholderData: keepPreviousData,
    enabled: Boolean(userId),
  });
}

/** Read from the server every time a round is opened, so a tightened release applies at once. */
export function useReviewDeck(roundId: string) {
  const userId = useLearnerKey();
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: reviewGameKeys.deck(userId, roundId),
    queryFn: async ({ signal }) => {
      try {
        return await reviewGamesApi.deck(roundId, signal);
      } catch (error) {
        if (isGameGone(error)) void queryClient.invalidateQueries({ queryKey: reviewGameKeys.lists(userId) });
        throw error;
      }
    },
    enabled: Boolean(userId),
    // A game keeps the questions it started with.
    staleTime: Infinity,
    gcTime: 0,
    refetchOnReconnect: false,
  });
}

export function useSaveReviewRun(roundId: string, onError: (error: unknown) => void) {
  const userId = useLearnerKey();
  const queryClient = useQueryClient();
  const refreshList = () => queryClient.invalidateQueries({ queryKey: reviewGameKeys.lists(userId) });
  return useMutation({
    mutationFn: (body: ReviewRunBody) =>
      reviewGamesApi.saveRun(roundId, body, AbortSignal.timeout(CHECK_TIMEOUT_MS)),
    onSuccess: ({ bestScore }) => {
      queryClient.setQueryData<ReviewGameDeckWire>(
        reviewGameKeys.deck(userId, roundId),
        (deck) => deck && { ...deck, game: { ...deck.game, bestScore } },
      );
      void refreshList();
    },
    onError: (error) => {
      onError(error);
      if (isGameGone(error)) void refreshList();
    },
  });
}
