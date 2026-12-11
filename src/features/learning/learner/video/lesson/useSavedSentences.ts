"use client";

import { useCallback, useEffect, useState } from "react";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import {
  deleteSavedSentence,
  readSavedSentences,
  savedSentenceId,
  writeSavedSentence,
  type SavedSentence,
} from "./savedSentences";

/** The video's saved sentences, kept in step with IndexedDB. */
export function useSavedSentences(videoId: string) {
  const [sentences, setSentences] = useState<readonly SavedSentence[]>([]);

  // IndexedDB is an external store, read once per video.
  useEffect(() => {
    let isCurrent = true;
    void readSavedSentences(videoId).then((stored) => {
      if (isCurrent) setSentences(stored);
    });
    return () => {
      isCurrent = false;
    };
  }, [videoId]);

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
