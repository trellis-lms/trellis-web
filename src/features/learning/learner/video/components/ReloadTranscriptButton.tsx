"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import {
  FAILURE_CODES,
  TRANSCRIPT_REQUEST_ERROR_MESSAGES,
  TRANSCRIPT_STATUSES,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import { failureCodeOf, transcriptStatusOf } from "@/entities/learning/videoStudy/videoStudy.mapping";
import { useRequestVideoTranscript } from "@/entities/learning/videoStudy/videoStudy.queries";
import { useStudiedTranscript } from "@/entities/learning/videoStudy/videoStudy.studied";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useMutationFeedback } from "@/shared/hooks/useMutationFeedback";
import { RefreshCw } from "@/ui/icons/lucide";
import { useStudyCapabilities } from "../hooks/useStudyCapabilities";
import { needsHostedCaptions } from "../shared/studyCapabilities";

export type ReloadTranscriptButtonProps = {
  videoId: string;
  /** The study language: the transcript is requested in it. */
  language: string;
  /** The backend has a ready transcript; the page opens it in place of the current one. */
  onReady: (transcriptId: string) => void;
};

/**
 * Fetches the video's whole transcript from the backend (YouTube captions through the worker): it
 * replaces a sample excerpt, an uploaded file or listening mode, refreshes a backend transcript, and
 * asks again for one that failed (the backend re-queues it once its retry delay has passed).
 */
export function ReloadTranscriptButton({ videoId, language, onReady }: ReloadTranscriptButtonProps) {
  const t = useTranslations("videoStudy");
  const request = useRequestVideoTranscript();
  const tAll = useTranslations();
  const feedback = useMutationFeedback({
    errorMessage: (cause) =>
      getApiErrorMessage(cause, tAll, {
        codeMessages: TRANSCRIPT_REQUEST_ERROR_MESSAGES,
        fallback: "videoStudy.library.requestError",
      }),
  });
  const needsComputer = needsHostedCaptions(useStudyCapabilities());
  const transcript = useStudiedTranscript(request.data?.id);
  const transcriptId = transcript.data?.id;
  const status = transcript.data ? transcriptStatusOf(transcript.data) : undefined;
  const isWorking = request.isPending || status === TRANSCRIPT_STATUSES.PENDING;

  // Opening the ready transcript is a navigation: an external system, triggered once it is ready.
  useEffect(() => {
    if (transcriptId && status === TRANSCRIPT_STATUSES.READY) onReady(transcriptId);
  }, [transcriptId, status, onReady]);

  return (
    <span className="flex flex-wrap items-center gap-2">
      <IconButton
        variant="ghost"
        size="sm"
        icon={<Icon icon={RefreshCw} size="sm" />}
        label={isWorking ? t("study.reloading") : t("study.reload")}
        tooltip={isWorking ? t("study.reloading") : t("study.reload")}
        isLoading={isWorking}
        onClick={() => request.mutate({ videoId, language, preferHostedCaptions: needsComputer }, feedback)}
      />
      {transcript.data && status === TRANSCRIPT_STATUSES.FAILED ? (
        <span role="alert" className="text-xs text-danger">
          {needsComputer && failureCodeOf(transcript.data) === FAILURE_CODES.UPSTREAM_BLOCKED
            ? t("failed.upstreamBlocked.useComputer")
            : t(`failed.${failureCodeOf(transcript.data)}.title`)}
        </span>
      ) : null}
    </span>
  );
}
