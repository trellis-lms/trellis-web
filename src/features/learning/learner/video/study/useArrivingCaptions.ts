"use client";

import { useEffect, useRef } from "react";
import { VIDEO_STUDY_QUERY } from "@/shared/constants/routes/videoStudy.routes";
import { NO_TRANSLATION } from "../hooks/useStudyTranslation";
import { MISSING_LANGUAGE_QUERY } from "../translation/translation.constants";

/**
 * Makes the address say what is studied once lines that were waited for are here, so a reload or a
 * shared address opens the same. Written straight into history: navigating would rebuild the player.
 */
export function useArrivingCaptions({
  isArrived,
  transcriptId,
  trackId,
  translationId,
  missingLanguage,
}: {
  /** The lines are here and the study language is chosen. */
  isArrived: boolean;
  transcriptId: string | undefined;
  trackId: string;
  translationId: string;
  missingLanguage: string | undefined;
}) {
  const isWritten = useRef(false);
  // The address bar is outside React.
  useEffect(() => {
    if (!isArrived || isWritten.current || !transcriptId) return;
    const url = new URL(window.location.href);
    url.searchParams.set(VIDEO_STUDY_QUERY.TRANSCRIPT, transcriptId);
    url.searchParams.set(VIDEO_STUDY_QUERY.TRACK, trackId);
    if (translationId !== NO_TRANSLATION) url.searchParams.set(VIDEO_STUDY_QUERY.TRANSLATION, translationId);
    if (missingLanguage) url.searchParams.set(MISSING_LANGUAGE_QUERY, missingLanguage);
    window.history.replaceState(window.history.state, "", url);
    isWritten.current = true;
  }, [isArrived, transcriptId, trackId, translationId, missingLanguage]);
}
