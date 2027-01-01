"use client";

import { useTranslations } from "next-intl";
import { lemmaOf } from "@/entities/learning/review/review.lemma";
import { useRemoveWordSource, useSaveWord, useVideoSaved } from "@/entities/learning/review/review.queries";
import type { WordMeaning } from "@/entities/learning/videoStudy/wordMeaning/wordMeaning.api";
import { pronunciationOfWord } from "@/entities/learning/videoStudy/videoStudy.pronunciation";
import type { SavedWord, TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { isReviewMocked } from "@/mocks/domains";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";

/** The parts of speech a card keeps. */
const SAVED_PARTS_OF_SPEECH = ["NOUN", "VERB", "ADJ", "ADV"] as const;

type Input = {
  videoId: string;
  transcriptId: string | undefined;
  language: string;
  /** This visit's words, kept by the study session when review runs on the sample backend. */
  sessionWords: readonly SavedWord[];
  saveToSession: (word: Omit<SavedWord, "id">) => void;
  removeFromSession: (id: string) => void;
};

/**
 * The words the learner saved from this video. On the backend each one is a word card of their review,
 * with this sentence as one of its sources; un-saving takes only this sentence off the card.
 */
export function useSavedWords({
  videoId,
  transcriptId,
  language,
  sessionWords,
  saveToSession,
  removeFromSession,
}: Input) {
  const t = useTranslations("videoStudy.popover"),
    toast = useAppToast();
  const isLive = !isReviewMocked();
  const saved = useVideoSaved(videoId, isLive);
  const save = useSaveWord(),
    removeSource = useRemoveWordSource();
  const onError = () => toast({ body: t("saveFailed"), tone: TOAST_TONES.ERROR });
  const serverWords = saved.data?.words ?? [];
  // "passions" joins the card of "passion", so the word is matched by its base form.
  const serverEntry = (word: string, segment: TranscriptSegment) =>
    serverWords.find(
      (entry) =>
        entry.startMs === segment.startMs &&
        (entry.lemma === lemmaOf(word, language) ||
          entry.surface.toLocaleLowerCase() === word.toLocaleLowerCase()),
    );
  const words: readonly SavedWord[] = isLive
    ? serverWords.map((entry) => ({
        id: entry.sourceId,
        word: entry.surface,
        meaning: entry.meaning,
        pronunciation: entry.pronunciation,
        sentence: entry.sentence,
        startMs: entry.startMs,
        endMs: entry.endMs,
      }))
    : sessionWords;

  return {
    words,
    /** On the backend the words stay in the learner's review; on the sample one only for this visit. */
    isKept: isLive,
    isSaving: save.isPending || removeSource.isPending,
    isSaved: (word: string, segment: TranscriptSegment) =>
      isLive
        ? serverEntry(word, segment) !== undefined
        : sessionWords.some((entry) => entry.word === word && entry.startMs === segment.startMs),
    save: (word: string, meaning: string, segment: TranscriptSegment, found?: WordMeaning) => {
      // The looked-up one is of this very word in this line; the track's readings fill in without it.
      const pronunciation = found?.cardPronunciation.length
        ? found.cardPronunciation
        : pronunciationOfWord(segment, word, language);
      if (!isLive) {
        saveToSession({
          pronunciation,
          word,
          meaning,
          sentence: segment.text,
          startMs: segment.startMs,
          endMs: segment.endMs,
        });
        return;
      }
      const partOfSpeech = SAVED_PARTS_OF_SPEECH.find((value) => value === found?.wordClass);
      save.mutate(
        {
          surface: word,
          language,
          ...(pronunciation.length ? { pronunciation } : {}),
          ...(meaning ? { meaning } : {}),
          ...(partOfSpeech ? { partOfSpeech } : {}),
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
    /**
     * Gives a word saved from this sentence the pronunciation its card still lacks. The card keeps
     * its meaning: saving a word the learner has only fills what is empty.
     */
    fillPronunciation: (word: string, segment: TranscriptSegment, said: readonly string[]) => {
      const entry = isLive ? serverEntry(word, segment) : undefined;
      if (!entry || entry.pronunciation.length > 0 || said.length === 0) return;
      save.mutate(
        {
          surface: entry.surface,
          language,
          pronunciation: [...said],
          source: {
            videoId,
            sentence: entry.sentence,
            startMs: entry.startMs,
            endMs: entry.endMs,
            ...(transcriptId ? { transcriptId } : {}),
          },
        },
        { onError },
      );
    },
    /** Takes one row of the list away, by its id. */
    removeById: (id: string) => {
      if (!isLive) {
        removeFromSession(id);
        return;
      }
      const entry = serverWords.find((item) => item.sourceId === id);
      if (entry) removeSource.mutate({ cardId: entry.cardId, sourceId: entry.sourceId }, { onError });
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
