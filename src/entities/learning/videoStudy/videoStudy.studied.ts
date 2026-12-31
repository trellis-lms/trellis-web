"use client";

import { useVideoTranscript } from "./videoStudy.queries";

/**
 * The transcript to study for a request: the one asked for, or, when the video has no captions in
 * that language, the captions it does have (`isFallback`). Apart from the other queries, which every
 * signed-in page loads.
 */
export function useStudiedTranscript(id: string | undefined) {
  const asked = useVideoTranscript(id);
  // The backend answers `null`, not a missing field, when the video has the asked language.
  const ownId = asked.data?.fallbackTranscriptId ?? undefined;
  const own = useVideoTranscript(ownId);
  const { data, error, isError } = ownId ? own : asked;
  return { data, error, isError, isFallback: ownId !== undefined };
}
