"use client";

import { useMemo } from "react";
import { BACKEND_TRANSCRIPT_STATUSES } from "@/entities/learning/videoStudy/videoStudy.constants";
import { hasReadingsService, segmentsWithReadings } from "@/entities/learning/videoStudy/videoStudy.mapping";
import { useTranscriptReadings } from "@/entities/learning/videoStudy/videoStudy.queries";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { isVideoMocked } from "@/mocks/domains";

export const READINGS_STATES = { NONE: "none", PREPARING: "preparing", READY: "ready" } as const;
export type ReadingsState = (typeof READINGS_STATES)[keyof typeof READINGS_STATES];

/**
 * The segments under study with the backend's readings once it has them, and where that stands.
 * `sourceTag` is set only on the track of a ready backend transcript; anything else is returned as is.
 * While preparing, the segments may already carry the readings of an older engine.
 */
export function useReadingSegments(
  transcriptId: string | undefined,
  sourceTag: string | undefined,
  segments: readonly TranscriptSegment[],
): { segments: readonly TranscriptSegment[]; state: ReadingsState } {
  const isAsked =
    !isVideoMocked() &&
    transcriptId !== undefined &&
    sourceTag !== undefined &&
    hasReadingsService(sourceTag);
  const { data, isError } = useTranscriptReadings(transcriptId, isAsked);
  const usable =
    isAsked && !isError && data?.status !== BACKEND_TRANSCRIPT_STATUSES.FAILED ? data : undefined;
  const read = useMemo(
    () => (usable ? segmentsWithReadings(segments, usable.lines) : segments),
    [segments, usable],
  );
  let state: ReadingsState = READINGS_STATES.NONE;
  if (isAsked && !isError && (!data || data.status === BACKEND_TRANSCRIPT_STATUSES.PENDING)) {
    state = READINGS_STATES.PREPARING;
  } else if (usable && read !== segments) state = READINGS_STATES.READY;
  return { segments: read, state };
}
