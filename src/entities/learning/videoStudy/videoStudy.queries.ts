"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/shared/api/apiError";
import { HTTP_STATUS } from "@/shared/constants/http";
import {
  BACKEND_TRANSCRIPT_STATUSES,
  READINGS_QUICK_POLLS,
  READINGS_SLOW_POLL_MS,
  TRANSCRIPT_POLL_MS,
  TRANSLATION_POLL_MS,
} from "./videoStudy.constants";
import {
  videoStudyMeApi,
  videoTranscriptApi,
  type RequestTranscriptBody,
  type SaveTranslationBody,
  type TranscriptResponse,
  type TranslationRequestResponse,
  type TranslationResponse,
  type UpdateVideoLearnerSettingsBody,
} from "./videoStudy.api";

export const videoTranscriptKeys = {
  all: ["videoTranscript"] as const,
  detail: (id: string) => [...videoTranscriptKeys.all, "detail", id] as const,
  readings: (id: string) => [...videoTranscriptKeys.detail(id), "readings"] as const,
  translation: (id: string, language: string) =>
    [...videoTranscriptKeys.detail(id), "translation", language] as const,
  translationRequest: (id: string, language: string) =>
    [...videoTranscriptKeys.detail(id), "translationRequest", language] as const,
};

/**
 * A server translation of a ready transcript, for browsers without an on-device translator. Reads
 * where it stands and asks for it the first time (404): reads poll, while asking is rate limited,
 * so the request is sent once. Polls while the worker translates.
 */
export function useServerTranslation(id: string | undefined, language: string | undefined, enabled: boolean) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: videoTranscriptKeys.translationRequest(id ?? "", language ?? ""),
    queryFn: async ({ signal }): Promise<TranslationRequestResponse> => {
      const transcriptId = id ?? "";
      const target = language ?? "";
      let view: TranslationRequestResponse;
      try {
        view = await videoTranscriptApi.translationRequest(transcriptId, target, signal);
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== HTTP_STATUS.NOT_FOUND) throw error;
        view = await videoTranscriptApi.requestTranslation(transcriptId, { targetLanguage: target });
      }
      if (view.status === BACKEND_TRANSCRIPT_STATUSES.READY) {
        // The transcript now lists the language as saved, and a server translation takes the place of
        // one a browser saved, so both are read again.
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: videoTranscriptKeys.detail(transcriptId), exact: true }),
          queryClient.invalidateQueries({ queryKey: videoTranscriptKeys.translation(transcriptId, target) }),
        ]);
      }
      return view;
    },
    enabled: enabled && id !== undefined && language !== undefined,
    refetchInterval: (query) =>
      query.state.data?.status === BACKEND_TRANSCRIPT_STATUSES.PENDING ? TRANSLATION_POLL_MS : false,
  });
}

/**
 * How a ready transcript is read. The first opening asks, which the backend answers at once when
 * it has the lines; then reads poll while the worker computes, as asking is rate limited. Readings are
 * an extra, so an error is not retried or reported.
 */
export function useTranscriptReadings(id: string | undefined, enabled: boolean) {
  const queryClient = useQueryClient();
  const queryKey = videoTranscriptKeys.readings(id ?? "");
  return useQuery({
    queryKey,
    queryFn: ({ signal }) =>
      queryClient.getQueryData(queryKey)
        ? videoTranscriptApi.readings(id ?? "", signal)
        : videoTranscriptApi.requestReadings(id ?? ""),
    enabled: enabled && id !== undefined,
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
    refetchInterval: ({ state }) => {
      if (state.status === "error" || state.data?.status !== BACKEND_TRANSCRIPT_STATUSES.PENDING)
        return false;
      return state.dataUpdateCount < READINGS_QUICK_POLLS ? TRANSLATION_POLL_MS : READINGS_SLOW_POLL_MS;
    },
  });
}

/** Asks again after a failure; the backend queues a new attempt once its retry delay has passed. */
export function useRetryServerTranslation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; language: string }) =>
      videoTranscriptApi.requestTranslation(input.id, { targetLanguage: input.language }),
    onSuccess: (view: TranslationRequestResponse) => {
      queryClient.setQueryData(
        videoTranscriptKeys.translationRequest(view.transcriptId, view.targetLanguage),
        view,
      );
    },
  });
}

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
    // A saved translation changes only when a server one replaces a browser's, which is read again then.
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

export const videoLearnerKeys = {
  me: ["videoLearner", "me"] as const,
};

export function useVideoLearner() {
  return useQuery({
    queryKey: videoLearnerKeys.me,
    queryFn: ({ signal }) => videoStudyMeApi.me(signal),
  });
}

export function useUpdateVideoLearnerSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateVideoLearnerSettingsBody) => videoStudyMeApi.updateSettings(body),
    onSuccess: (learner) => queryClient.setQueryData(videoLearnerKeys.me, learner),
  });
}
