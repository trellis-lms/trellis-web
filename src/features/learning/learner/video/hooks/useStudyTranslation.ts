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
import { TRANSLATION_SOURCES } from "../shared/studyCapabilities";
import { DEVICE_FAILURES, machineTranslationTarget } from "../translation/translation.constants";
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
  /** False while the learner has the translation turned off: nothing new is asked for or shown. */
  isShown?: boolean;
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
  isShown = true,
}: Input) {
  const machineTarget = machineTranslationTarget(translationId);
  // A backend transcript may already have this translation saved by an earlier learner; then it is
  // read, not translated again, and works in browsers without a translator.
  const storedTargets = video?.storedTranslations ?? [];
  const isStored = machineTarget !== undefined && !isCaptureTrack && storedTargets.includes(machineTarget);
  const stored = useStoredTranslation(transcriptId, machineTarget, isStored);
  // Where this browser translates, by what it can do and what the administrator allows.
  const capabilities = useStudyCapabilities();
  const serverTranslation = useVideoLearner().data?.serverTranslation;
  const isBackendTrack = transcriptId !== undefined && !isCaptureTrack;
  const usesServer =
    isBackendTrack && capabilities.isDetected && capabilities.translation === TRANSLATION_SOURCES.SERVER;
  const saveTranslation = useSaveTranslation();
  const machine = useBrowserTranslation(
    segments,
    language === CONTENT_LANGUAGES.UNKNOWN ? undefined : language,
    !isShown || isStored || usesServer || capabilities.translation === TRANSLATION_SOURCES.OFF
      ? undefined
      : machineTarget,
    (translated) => {
      // Only a backend transcript can be shared; listening mode's transcript stays in this browser.
      if (!transcriptId || !machineTarget || isCaptureTrack || !capabilities.sharesTranslations) return;
      if (translated.some((segment) => segment.text.length === 0)) return;
      saveTranslation.mutate({
        id: transcriptId,
        language: machineTarget,
        body: { engine: TRANSLATION_ENGINES.BROWSER_ON_DEVICE, segments: [...translated] },
      });
    },
  );
  const fallsBack =
    isBackendTrack &&
    capabilities.canUseServer &&
    serverTranslation === true &&
    DEVICE_FAILURES.includes(machine.status);
  // Said before anything is chosen, so nobody picks a translation that cannot be made.
  const isServerUnavailable = usesServer && serverTranslation === false;
  const canTranslateOnServer = isBackendTrack && capabilities.canUseServer && serverTranslation !== false;
  const isOnServer =
    machineTarget !== undefined && !isStored && (usesServer || fallsBack) && serverTranslation === true;
  const server = useServerTranslation(transcriptId, machineTarget, isOnServer && isShown);
  const retryServer = useRetryServerTranslation();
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
    translations: isShown ? translations : undefined,
    /** The lines whether shown or not, for what is saved with a sentence. */
    heldTranslations: translations,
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
    capabilities,
  };
}
