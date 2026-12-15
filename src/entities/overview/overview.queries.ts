"use client";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { overviewApi } from "./overview.api";
import type { OverviewState, RelationshipFilter } from "./overview.types";
export const overviewKeys = {
  all: ["overview"] as const,
  overview: (userId: string, state: OverviewState) =>
    [...overviewKeys.all, userId, "overview", state] as const,
  relationships: (userId: string, relationship: RelationshipFilter, state: OverviewState) =>
    [...overviewKeys.all, userId, "relationships", relationship, state] as const,
};
export function useOverview(userId: string, state: OverviewState, enabled: boolean) {
  return useQuery({
    queryKey: overviewKeys.overview(userId, state),
    queryFn: ({ signal }) => overviewApi.overview(state, signal),
    enabled,
    retry: false,
  });
}
export function useOverviewRelationships(
  userId: string,
  relationship: RelationshipFilter,
  state: OverviewState,
  enabled: boolean,
) {
  return useInfiniteQuery({
    queryKey: overviewKeys.relationships(userId, relationship, state),
    queryFn: ({ signal, pageParam }) => overviewApi.relationships(relationship, state, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.nextCursor : undefined),
    enabled,
    retry: false,
  });
}
