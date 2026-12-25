"use client";
import { useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import { BACKEND_TRANSCRIPT_STATUSES as STATUS } from "@/entities/learning/videoStudy/videoStudy.constants";
import {
  hasReadingsService,
  segmentsWithReadings,
  toTranscriptView,
} from "@/entities/learning/videoStudy/videoStudy.mapping";
import { useTranscriptReadings, useVideoTranscript } from "@/entities/learning/videoStudy/videoStudy.queries";
import { withMeanings, withReadingPieces } from "@/entities/videoLessons/videoLessons.enrich";
import {
  NO_TRANSLATION,
  useStudyTranslation,
} from "@/features/learning/learner/video/hooks/useStudyTranslation";
import {
  machineTranslationId,
  TRANSLATION_STATUSES,
} from "@/features/learning/learner/video/translation/translation.constants";
import type { Locale } from "@/i18n/routing";

type Change = (update: (current: VideoLessonDraft) => VideoLessonDraft) => void;

/**
 * Fills in what a new lesson lacks: the meaning of each sentence in the teacher's language and the
 * readings of a Chinese or Japanese one. Both arrive while the teacher already works, so they only go
 * to sentences that are still as they came.
 */
export function useLessonEnrichment(initial: VideoLessonDraft, isNew: boolean, change: Change) {
  const locale = useLocale() as Locale;
  // What was missing when the page opened: a teacher who empties a meaning later wants it empty.
  const [missing] = useState(() => ({
    meanings: isNew && !initial.translations.length && initial.language !== locale,
    readings: isNew && !initial.cues.some((cue) => cue.pieces?.length),
  }));
  const [segments] = useState(initial.cues);

  const transcript = useVideoTranscript(
    missing.meanings || missing.readings ? initial.transcriptId : undefined,
  );
  const video = useMemo(
    () => (transcript.data ? toTranscriptView(transcript.data) : undefined),
    [transcript.data],
  );
  const sourceTag = video?.tracks[0]?.sourceTag;
  const readings = useTranscriptReadings(
    initial.transcriptId,
    missing.readings && sourceTag !== undefined && hasReadingsService(sourceTag),
  );
  const translation = useStudyTranslation({
    video,
    transcriptId: initial.transcriptId,
    segments,
    language: initial.language,
    // A transcript may already have the translation, so it is read before anything is translated.
    translationId:
      missing.meanings && (!initial.transcriptId || !transcript.isPending)
        ? machineTranslationId(locale)
        : NO_TRANSLATION,
    isCaptureTrack: false,
  });

  const lines = readings.data?.status === STATUS.READY ? readings.data.lines : undefined;
  useEffect(() => {
    if (!lines || !video) return;
    const original = video.segmentsByTrack[video.tracks[0]?.id ?? ""] ?? [];
    change((current) => withReadingPieces(current, segmentsWithReadings(original, lines)));
  }, [lines, video, change]);

  const isTranslated = translation.isStored || translation.machine.status === TRANSLATION_STATUSES.READY;
  const meanings = isTranslated ? translation.translations : undefined;
  useEffect(() => {
    if (!missing.meanings || !meanings) return;
    change((current) => withMeanings(current, segments, meanings));
  }, [missing.meanings, meanings, segments, change]);

  return { translation, total: segments.length, isTranslating: missing.meanings && !meanings };
}
