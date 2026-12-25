"use client";
import { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { wordsLookup } from "@/entities/instructor/videoLessons/videoLessons.drafts";
import {
  BACKEND_TRANSCRIPT_STATUSES as STATUS,
  TRANSLATION_ENGINES,
  TRANSLATION_FAILURE_CODES,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import {
  useRetryServerTranslation,
  useServerTranslation,
  useStoredTranslation,
  useVideoTranscript,
} from "@/entities/learning/videoStudy/videoStudy.queries";
import type { Locale } from "@/i18n/routing";
import type { SuggestionNotice } from "../editor/VocabularyTab";

/**
 * Words worth learning in a real video, with their meaning in the teacher's language. They come with
 * the server's translation of the transcript, so it is asked for when the language has none, or only
 * one a browser made. A lesson in the teacher's own language has nothing to translate, so nothing to
 * suggest.
 */
export function useWordSuggestions(transcriptId: string | undefined, language: string) {
  const t = useTranslations("videoLessons.editor.suggestions"),
    locale = useLocale() as Locale;
  const isWanted = transcriptId !== undefined && language !== locale;
  const transcript = useVideoTranscript(isWanted ? transcriptId : undefined);
  const isReady = transcript.data?.status === STATUS.READY;
  const isStored = Boolean(transcript.data?.availableTranslations?.includes(locale));
  const stored = useStoredTranslation(transcriptId, locale, isWanted && isReady && isStored);
  const fromServer = stored.data?.engine === TRANSLATION_ENGINES.SERVER_MACHINE;
  const server = useServerTranslation(
    transcriptId,
    locale,
    isWanted && isReady && (!isStored || (stored.isSuccess && !fromServer)),
  );
  const retry = useRetryServerTranslation();
  const words = fromServer ? stored.data?.words : undefined;
  const meaningOf = useMemo(
    () => (words?.length ? wordsLookup(words, language) : undefined),
    [words, language],
  );

  let notice: SuggestionNotice | undefined;
  if (!isWanted || meaningOf) notice = undefined;
  else if (words) notice = { text: t("none") };
  else if (server.data?.failureCode === TRANSLATION_FAILURE_CODES.NOT_CONFIGURED)
    notice = { text: t("byHand") };
  else if (server.isError || stored.isError || server.data?.status === STATUS.FAILED) {
    const failed = server.data;
    notice = {
      text: t("failed"),
      action: {
        label: t("retry"),
        onClick: () =>
          failed
            ? retry.mutate({ id: failed.transcriptId, language: failed.targetLanguage })
            : void (stored.isError ? stored.refetch() : server.refetch()),
      },
    };
  } else if (transcript.data && !isReady) notice = undefined;
  else notice = { text: t("loading") };
  return { meaningOf, notice };
}
