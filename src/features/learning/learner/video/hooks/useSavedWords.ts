"use client";

import { useTranslations } from "next-intl";
import { useRemoveWordSource, useSaveWord, useVideoSaved } from "@/entities/learning/review/review.queries";
import type { SavedWord, TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { isReviewMocked } from "@/mocks/domains";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";

type Input = {
  videoId: string;
  transcriptId: string | undefined;
  language: string;
  /** This visit's words, kept by the study session when review runs on the sample backend. */
  sessionWords: readonly SavedWord[];
  saveToSession: (word: Omit<SavedWord, "id">) => void;
};

/**
 * The words the learner saved from this video. On the backend each one is a word card of their review,
 * with this sentence as one of its sources; un-saving takes only this sentence off the card.
 */
export function useSavedWords({ videoId, transcriptId, language, sessionWords, saveToSession }: Input) {
  const t = useTranslations("videoStudy.popover"),
    toast = useAppToast();
  const isLive = !isReviewMocked();
  const saved = useVideoSaved(videoId, isLive);
  const save = useSaveWord(),
    removeSource = useRemoveWordSource();
  const onError = () => toast({ body: t("saveFailed"), tone: TOAST_TONES.ERROR });
  const serverWords = saved.data?.words ?? [];
  const sameWord = (left: string, right: string) => left.toLocaleLowerCase() === right.toLocaleLowerCase();
  const serverEntry = (word: string, segment: TranscriptSegment) =>
    serverWords.find((entry) => entry.startMs === segment.startMs && sameWord(entry.surface, word));

  return {
    count: isLive ? serverWords.length : sessionWords.length,
    isSaving: save.isPending || removeSource.isPending,
    isSaved: (word: string, segment: TranscriptSegment) =>
      isLive
        ? serverEntry(word, segment) !== undefined
        : sessionWords.some((entry) => entry.word === word && entry.startMs === segment.startMs),
    save: (word: string, meaning: string, segment: TranscriptSegment) => {
      if (!isLive) {
        saveToSession({
          word,
          meaning,
          sentence: segment.text,
          startMs: segment.startMs,
          endMs: segment.endMs,
        });
        return;
      }
      save.mutate(
        {
          surface: word,
          language,
          ...(meaning ? { meaning } : {}),
          source: {
            videoId,
            sentence: segment.text,
            startMs: segment.startMs,
            endMs: segment.endMs,
            ...(transcriptId ? { transcriptId } : {}),
          },
        },
        { onError },
      );
    },
    /** Only on the backend: this visit's words on the sample backend are not taken back. */
    remove: isLive
      ? (word: string, segment: TranscriptSegment) => {
          const entry = serverEntry(word, segment);
          if (entry) removeSource.mutate({ cardId: entry.cardId, sourceId: entry.sourceId }, { onError });
        }
      : undefined,
  };
}
