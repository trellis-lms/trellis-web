"use client";

import { useMemo } from "react";
import { CONTENT_LANGUAGES, TRANSLATION_ENGINES } from "@/entities/learning/videoStudy/videoStudy.constants";
import {
  useRetryServerTranslation,
  useSaveTranslation,
  useServerTranslation,
  useStoredTranslation,
  useVideoLearner,
} from "@/entities/learning/videoStudy/videoStudy.queries";
import type { TranscriptSegment, TranscriptView } from "@/entities/learning/videoStudy/videoStudy.types";
import { translateOnServerInstead, TRANSLATION_SOURCES } from "../shared/studyCapabilities";
import { machineTranslationTarget } from "../translation/translation.constants";
import { useBrowserTranslation } from "../translation/useBrowserTranslation";
import { useStudyCapabilities } from "./useStudyCapabilities";

/** The translation choice that shows none. */
export const NO_TRANSLATION = "none";

type Input = {
  video: TranscriptView | undefined;
  transcriptId: string | undefined;
  segments: readonly TranscriptSegment[];
  language: string;
  translationId: string;
  isCaptureTrack: boolean;
};

/**
 * The lines shown under the transcript, wherever they come from: a track of the video, a translation
 * already stored, the browser's own translator, or the server.
 */
export function useStudyTranslation({
  video,
  transcriptId,
  segments,
  language,
  translationId,
  isCaptureTrack,
}: Input) {
  const machineTarget = machineTranslationTarget(translationId);
  // A backend transcript may already have this translation saved by an earlier learner; then it is
  // read, not translated again, and works in browsers without a translator.
  const storedTargets = video?.storedTranslations ?? [];
  const isStored = machineTarget !== undefined && !isCaptureTrack && storedTargets.includes(machineTarget);
  const stored = useStoredTranslation(transcriptId, machineTarget, isStored);
  // Browsers without an on-device translator (Safari, every iOS browser, Firefox) ask the server,
  // which translates a backend transcript once for every learner.
  const capabilities = useStudyCapabilities();
  const serverTranslation = useVideoLearner().data?.serverTranslation;
  const isBackendTrack = transcriptId !== undefined && !isCaptureTrack;
  const needsServer =
    isBackendTrack && capabilities.isDetected && capabilities.translation === TRANSLATION_SOURCES.SERVER;
  // Said before anything is chosen, so nobody picks a translation that cannot be made.
  const isServerUnavailable = needsServer && serverTranslation === false;
  const canTranslateOnServer = isBackendTrack && serverTranslation !== false;
  const isOnServer = machineTarget !== undefined && !isStored && needsServer && serverTranslation === true;
  const server = useServerTranslation(transcriptId, machineTarget, isOnServer);
  const retryServer = useRetryServerTranslation();
  const saveTranslation = useSaveTranslation();
  const machine = useBrowserTranslation(
    segments,
    language === CONTENT_LANGUAGES.UNKNOWN ? undefined : language,
    isStored || needsServer ? undefined : machineTarget,
    (translated) => {
      // Only a backend transcript can be shared; listening mode's transcript stays in this browser.
      if (!transcriptId || !machineTarget || isCaptureTrack) return;
      if (translated.some((segment) => segment.text.length === 0)) return;
      saveTranslation.mutate({
        id: transcriptId,
        language: machineTarget,
        body: { engine: TRANSLATION_ENGINES.BROWSER_ON_DEVICE, segments: [...translated] },
      });
    },
  );
  /** In the selector's own event handler: the gesture a missing language pack needs. */
  const prepareChoice = (optionId: string) => {
    const target = machineTranslationTarget(optionId);
    if (!target || capabilities.translation !== TRANSLATION_SOURCES.ON_DEVICE) return;
    if (!isCaptureTrack && storedTargets.includes(target)) return;
    machine.prepare(target);
  };
  const storedSegments = useMemo(
    () =>
      stored.data
        ? segments.map((segment, index) => ({
            startMs: segment.startMs,
            endMs: segment.endMs,
            text: stored.data.segments[index]?.text ?? "",
          }))
        : undefined,
    [stored.data, segments],
  );
  const translations =
    machineTarget !== undefined
      ? isStored
        ? storedSegments
        : machine.segments
      : translationId === NO_TRANSLATION
        ? undefined
        : video?.segmentsByTrack[translationId];

  return {
    translations,
    machineTarget,
    machine,
    isStored,
    isOnServer,
    server,
    retryServer,
    storedTargets,
    canTranslateOnServer,
    isServerUnavailable,
    prepareChoice,
    /** Given when the server can translate instead of this browser; only ever pressed, never automatic. */
    serverInstead: isBackendTrack && serverTranslation === true ? translateOnServerInstead : undefined,
    capabilities,
  };
}
