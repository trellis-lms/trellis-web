"use client";

import { keepPreviousData, useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";
import { examRoundsKeys } from "@/entities/examRounds/examRounds.queries";
import { gradebookApi } from "./gradebook.api";
import { GRADEBOOK_PAGE_SIZE } from "./gradebook.constants";
import type { GradebookQuery } from "./gradebook.types";

/** Under the rounds' key: marking, releasing and closing all change what the gradebook shows. */
export const gradebookKeys = {
  all: [...examRoundsKeys.all, "gradebook"] as const,
  rows: (query: GradebookQuery) => [...gradebookKeys.all, "rows", query] as const,
  figures: (query: GradebookQuery) => [...gradebookKeys.all, "figures", query] as const,
};

export function useGradebook(query: GradebookQuery, { enabled = true }: { enabled?: boolean } = {}) {
  return useInfiniteQuery({
    queryKey: gradebookKeys.rows(query),
    queryFn: ({ signal, pageParam }) => gradebookApi.rows(query, GRADEBOOK_PAGE_SIZE, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => (page.hasNext ? page.nextCursor : undefined),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useGradebookFigures(query: GradebookQuery, { enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: gradebookKeys.figures(query),
    queryFn: ({ signal }) => gradebookApi.figures(query, signal),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export const useExportGradebook = () =>
  useMutation({ mutationFn: (query: GradebookQuery) => gradebookApi.export(query) });
