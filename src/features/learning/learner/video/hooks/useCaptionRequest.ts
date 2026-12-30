"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { TRANSCRIPT_STATUSES } from "@/entities/learning/videoStudy/videoStudy.constants";
import {
  failureCodeOf,
  toTranscriptView,
  transcriptStatusOf,
} from "@/entities/learning/videoStudy/videoStudy.mapping";
import { useRequestVideoTranscript } from "@/entities/learning/videoStudy/videoStudy.queries";
import { useStudiedTranscript } from "@/entities/learning/videoStudy/videoStudy.studied";
import type { CaptureLanguage } from "../capture/capture.constants";

export type CaptionRequest = {
  videoId: string;
  language: CaptureLanguage;
  transcriptId?: string;
  /** The learner has been taken to the study screen; coming back starts afresh. */
  isOpened?: boolean;
};

/** In the query cache, so it outlives the page and goes with everything else at sign-out. */
const WAITING_KEY = ["videoTranscriptWaiting"] as const;

/**
 * The captions a learner asked for and is still waiting on, or has not acted on yet. Leaving the
 * library does not lose them: coming back finds the same wait, failure or ready video.
 */
export function useCaptionRequest() {
  const queryClient = useQueryClient();
  const request = useRequestVideoTranscript();
  const stored =
    useQuery<CaptionRequest | null>({
      queryKey: WAITING_KEY,
      queryFn: () => null,
      enabled: false,
      gcTime: Number.POSITIVE_INFINITY,
    }).data ?? undefined;
  // What was already there when the page opened; one that has been opened is finished with.
  const [first] = useState(() => queryClient.getQueryData<CaptionRequest | null>(WAITING_KEY) ?? undefined);
  const current = first?.isOpened && stored === first ? undefined : stored;
  const resumed = first?.isOpened ? undefined : first;
  /** Asked for by a press on this visit: only then may the study screen open by itself. */
  const [isAskedHere, setIsAskedHere] = useState(false);
  const transcript = useStudiedTranscript(current?.transcriptId);
  const response = current ? transcript.data : undefined;
  const status = response ? transcriptStatusOf(response) : undefined;
  const error = request.error ?? (current ? transcript.error : null);

  const keep = (next: CaptionRequest | null) => queryClient.setQueryData(WAITING_KEY, next);
  const isStill = (asked: CaptionRequest) => queryClient.getQueryData(WAITING_KEY) === asked;

  const ask = (videoId: string, language: CaptureLanguage, preferHostedCaptions: boolean) => {
    const asked = keep({ videoId, language }) as CaptionRequest;
    setIsAskedHere(true);
    // `mutateAsync`: the answer must be kept even when the learner has left the page meanwhile.
    request
      .mutateAsync({ videoId, language, preferHostedCaptions })
      .then((answer) => {
        if (isStill(asked)) keep({ ...asked, transcriptId: answer.id });
      })
      .catch(() => {
        if (isStill(asked)) keep(null);
      });
  };

  return {
    current,
    resumed,
    isAskedHere,
    ask,
    /** The study screen is opening: this page keeps showing its wait, the next visit starts afresh. */
    handOver: () => {
      if (current) keep({ ...current, isOpened: true });
    },
    /** Stops waiting. The server goes on; asking again finds what it has made. */
    forget: () => {
      keep(null);
      request.reset();
    },
    isPending:
      current !== undefined &&
      (status === TRANSCRIPT_STATUSES.PENDING || (status === undefined && !transcript.isError)),
    failure: response && status === TRANSCRIPT_STATUSES.FAILED ? failureCodeOf(response) : undefined,
    readyVideo: response && status === TRANSCRIPT_STATUSES.READY ? toTranscriptView(response) : undefined,
    error,
    /** The transcript to open: of the video's own captions when it has none in the asked language. */
    transcriptId: response?.id,
    /** The asked language, only when the video has no captions in it. */
    missingLanguage: current && transcript.isFallback ? current.language : undefined,
  };
}

/** The study screen has shown how a wait ended, so the library has nothing left to offer for it. */
export function useForgetCaptionRequest(videoId: string, isSettled: boolean) {
  const queryClient = useQueryClient();
  // The query cache is an external store; it is cleared once the answer has been seen.
  useEffect(() => {
    if (!isSettled) return;
    if (queryClient.getQueryData<CaptionRequest | null>(WAITING_KEY)?.videoId === videoId) {
      queryClient.setQueryData(WAITING_KEY, null);
    }
  }, [isSettled, videoId, queryClient]);
}
