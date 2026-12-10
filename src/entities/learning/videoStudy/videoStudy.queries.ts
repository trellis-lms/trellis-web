"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BACKEND_TRANSCRIPT_STATUSES, TRANSCRIPT_POLL_MS } from "./videoStudy.constants";
import {
  videoPracticeApi,
  videoTranscriptApi,
  type PracticeAnswerBody,
  type RequestTranscriptBody,
  type SaveTranslationBody,
  type TranscriptResponse,
  type TranslationResponse,
} from "./videoStudy.api";

export const videoTranscriptKeys = {
  all: ["videoTranscript"] as const,
  detail: (id: string) => [...videoTranscriptKeys.all, "detail", id] as const,
  translation: (id: string, language: string) =>
    [...videoTranscriptKeys.detail(id), "translation", language] as const,
};

/** A saved translation, fetched only when the transcript lists one for `language`. */
export function useStoredTranslation(
  id: string | undefined,
  language: string | undefined,
  isStored: boolean,
) {
  return useQuery({
    queryKey: videoTranscriptKeys.translation(id ?? "", language ?? ""),
    queryFn: ({ signal }) => videoTranscriptApi.translation(id ?? "", language ?? "", signal),
    enabled: id !== undefined && language !== undefined && isStored,
    // A saved translation never changes: the first one for a language is kept.
    staleTime: Number.POSITIVE_INFINITY,
  });
}

export function useSaveTranslation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; language: string; body: SaveTranslationBody }) =>
      videoTranscriptApi.saveTranslation(input.id, input.language, input.body),
    onSuccess: (translation: TranslationResponse) => {
      queryClient.setQueryData(
        videoTranscriptKeys.translation(translation.transcriptId, translation.targetLanguage),
        translation,
      );
      // The transcript's list of saved languages changed.
      void queryClient.invalidateQueries({
        queryKey: videoTranscriptKeys.detail(translation.transcriptId),
        exact: true,
      });
    },
  });
}

/** Polls while the worker is still fetching; a ready or failed transcript never changes again. */
export function useVideoTranscript(id: string | undefined) {
  return useQuery({
    queryKey: videoTranscriptKeys.detail(id ?? ""),
    queryFn: ({ signal }) => videoTranscriptApi.detail(id ?? "", signal),
    enabled: id !== undefined,
    refetchInterval: (query) =>
      query.state.data?.status === BACKEND_TRANSCRIPT_STATUSES.PENDING ? TRANSCRIPT_POLL_MS : false,
  });
}

export function useRequestVideoTranscript() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: RequestTranscriptBody) => videoTranscriptApi.request(body),
    onSuccess: (transcript: TranscriptResponse) => {
      queryClient.setQueryData(videoTranscriptKeys.detail(transcript.id), transcript);
    },
  });
}

/** Fire-and-forget: nothing on screen reads a recorded answer back yet. */
export function useRecordPracticeAnswer() {
  return useMutation({ mutationFn: (body: PracticeAnswerBody) => videoPracticeApi.recordAnswer(body) });
}
