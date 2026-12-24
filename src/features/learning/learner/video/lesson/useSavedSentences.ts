"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { REVIEW_ERROR_CODES } from "@/entities/learning/review/review.constants";
import { useRemoveSentence, useSaveSentence, useVideoSaved } from "@/entities/learning/review/review.queries";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { isReviewMocked } from "@/mocks/domains";
import { ApiError } from "@/shared/api/apiError";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import {
  deleteSavedSentence,
  readSavedSentences,
  savedSentenceId,
  writeSavedSentence,
  type SavedSentence,
} from "./savedSentences";

/** What a sentence card on the backend needs besides the sentence itself. */
export type SentenceSource = {
  videoTitle: string;
  transcriptId: string | undefined;
  isSpokenInVideo: boolean;
};

const NO_SENTENCES: readonly SavedSentence[] = [];

/**
 * The video's saved sentences. On the backend each one is a sentence card of the learner's review;
 * with the sample backend they are kept in this browser (IndexedDB).
 */
export function useSavedSentences(videoId: string, source: SentenceSource) {
  const isLive = !isReviewMocked();
  const local = useLocalSavedSentences(videoId, !isLive);
  const server = useServerSavedSentences(videoId, source, isLive);
  return isLive ? server : local;
}

function useServerSavedSentences(videoId: string, source: SentenceSource, isEnabled: boolean) {
  const t = useTranslations("videoStudy.savedSentences"),
    toast = useAppToast();
  const saved = useVideoSaved(videoId, isEnabled);
  const save = useSaveSentence(),
    drop = useRemoveSentence();
  const sentences = useMemo(
    () =>
      (saved.data?.sentences ?? []).map((sentence): SavedSentence => ({
        id: sentence.cardId,
        videoId,
        language: "",
        startMs: sentence.startMs,
        endMs: sentence.endMs,
        text: sentence.sentence,
        translation: sentence.translation || undefined,
        savedAt: "",
      })),
    [saved.data, videoId],
  );
  const failed = useCallback(
    (error: unknown) =>
      toast({
        // A missed sentence stays while automatic sentence cards are on: the review asks it again.
        body:
          error instanceof ApiError && error.code === REVIEW_ERROR_CODES.SENTENCE_KEPT
            ? t("kept")
            : t("saveFailed"),
        tone: TOAST_TONES.ERROR,
      }),
    [t, toast],
  );
  const remove = useCallback((cardId: string) => drop.mutate(cardId, { onError: failed }), [drop, failed]);
  const isSaved = useCallback(
    (startMs: number) => sentences.some((sentence) => sentence.startMs === startMs),
    [sentences],
  );
  const toggle = useCallback(
    (segment: TranscriptSegment, language: string, translation: string | undefined) => {
      const existing = sentences.find((sentence) => sentence.startMs === segment.startMs);
      if (existing) {
        remove(existing.id);
        return;
      }
      save.mutate(
        {
          videoId,
          language,
          sentence: segment.text,
          startMs: segment.startMs,
          endMs: segment.endMs,
          spokenInVideo: source.isSpokenInVideo,
          ...(source.transcriptId ? { transcriptId: source.transcriptId } : {}),
          ...(source.videoTitle ? { videoTitle: source.videoTitle } : {}),
          ...(translation ? { translation } : {}),
        },
        { onError: failed },
      );
    },
    [
      sentences,
      remove,
      save,
      videoId,
      source.isSpokenInVideo,
      source.transcriptId,
      source.videoTitle,
      failed,
    ],
  );
  return { sentences: isEnabled ? sentences : NO_SENTENCES, isSaved, toggle, remove };
}

/** The sample backend's copy, kept in step with IndexedDB. */
function useLocalSavedSentences(videoId: string, isEnabled: boolean) {
  const [sentences, setSentences] = useState<readonly SavedSentence[]>([]);

  // IndexedDB is an external store, read once per video.
  useEffect(() => {
    if (!isEnabled) return;
    let isCurrent = true;
    void readSavedSentences(videoId).then((stored) => {
      if (isCurrent) setSentences(stored);
    });
    return () => {
      isCurrent = false;
    };
  }, [videoId, isEnabled]);

  const isSaved = useCallback(
    (startMs: number) => sentences.some((sentence) => sentence.id === savedSentenceId(videoId, startMs)),
    [sentences, videoId],
  );

  const toggle = useCallback(
    (segment: TranscriptSegment, language: string, translation: string | undefined) => {
      const id = savedSentenceId(videoId, segment.startMs);
      if (sentences.some((sentence) => sentence.id === id)) {
        setSentences((current) => current.filter((sentence) => sentence.id !== id));
        deleteSavedSentence(id).catch(() => undefined);
        return;
      }
      const sentence: SavedSentence = {
        id,
        videoId,
        language,
        startMs: segment.startMs,
        endMs: segment.endMs,
        text: segment.text,
        translation: translation || undefined,
        savedAt: new Date().toISOString(),
      };
      setSentences((current) => [...current, sentence].sort((left, right) => left.startMs - right.startMs));
      // Losing the write only loses this save; the list on screen already shows it.
      writeSavedSentence(sentence).catch(() => undefined);
    },
    [sentences, videoId],
  );

  const remove = useCallback((id: string) => {
    setSentences((current) => current.filter((sentence) => sentence.id !== id));
    deleteSavedSentence(id).catch(() => undefined);
  }, []);

  return { sentences, isSaved, toggle, remove };
}
