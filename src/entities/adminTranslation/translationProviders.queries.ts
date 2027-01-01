"use client";

import { appConfigKeys } from "@/entities/appConfig/appConfig.queries";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { translationProvidersApi } from "./translationProviders.api";
import { TRANSLATION_REFRESH_MS } from "./translationProviders.constants";
import type {
  TranslationKeySave,
  TranslationPolicySave,
  TranslationPreview,
  TranslationProviderTest,
  TranslationProvidersModel,
} from "./translationProviders.types";
import { translationConflictCurrent } from "./translationProviders.utils";

export const translationProvidersKeys = {
  all: ["translation-providers"] as const,
  providers: () => [...translationProvidersKeys.all, "providers"] as const,
  history: () => [...translationProvidersKeys.all, "history"] as const,
};

export function useTranslationProviders() {
  return useQuery({
    queryKey: translationProvidersKeys.providers(),
    queryFn: ({ signal }) => translationProvidersApi.providers(signal),
    refetchInterval: TRANSLATION_REFRESH_MS,
  });
}

export function useTranslationHistory() {
  return useInfiniteQuery({
    queryKey: translationProvidersKeys.history(),
    queryFn: ({ signal, pageParam }) => translationProvidersApi.history(pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor,
  });
}

/** A save answers with the whole page state, so it is shown without reading it again. */
function useApplySaved() {
  const queryClient = useQueryClient();
  return (model: TranslationProvidersModel) => {
    queryClient.setQueryData(translationProvidersKeys.providers(), model);
    void queryClient.invalidateQueries({ queryKey: translationProvidersKeys.history() });
  };
}

export function useSaveTranslationPolicy() {
  const queryClient = useQueryClient();
  const apply = useApplySaved();
  return useMutation({
    mutationFn: (command: TranslationPolicySave) => translationProvidersApi.savePolicy(command),
    onSuccess: (model) => {
      apply(model);
      // The routing reaches browsers through app-config, this tab's included.
      void queryClient.invalidateQueries({ queryKey: appConfigKeys.all });
    },
    // A conflict carries what the other admin saved, so the form can offer to load it.
    onError: (cause) => {
      const current = translationConflictCurrent(cause);
      if (current) queryClient.setQueryData(translationProvidersKeys.providers(), current);
      else return queryClient.invalidateQueries({ queryKey: translationProvidersKeys.providers() });
    },
  });
}

export function useSaveTranslationKey() {
  const apply = useApplySaved();
  return useMutation({
    mutationFn: ({ provider, key }: TranslationKeySave) =>
      key === null
        ? translationProvidersApi.removeKey(provider)
        : translationProvidersApi.saveKey(provider, key),
    onSuccess: apply,
  });
}

/** A test can mark a key as refused, or clear that mark, so the page state is read again. */
export function useTestTranslationProvider() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (command: TranslationProviderTest) => translationProvidersApi.test(command),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: translationProvidersKeys.providers() }),
  });
}

/** A trial spends characters and may mark or clear the key, so the page state is read again. */
export function usePreviewTranslation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (command: TranslationPreview) => translationProvidersApi.preview(command),
    onSettled: () => queryClient.invalidateQueries({ queryKey: translationProvidersKeys.providers() }),
  });
}
