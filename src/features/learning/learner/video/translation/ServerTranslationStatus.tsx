"use client";

import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import {
  BACKEND_TRANSCRIPT_STATUSES,
  TRANSLATION_DAILY_LIMIT_CODE,
  TRANSLATION_PLATFORM_LIMIT_CODE,
  TRANSLATION_TOO_LONG_CODE,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import type { TranslationRequestResponse } from "@/entities/learning/videoStudy/videoStudy.api";
import { ApiError } from "@/shared/api/apiError";
import { formatDateTime, formatNumber } from "@/shared/lib/format";
import { RefreshCw } from "@/ui/icons/lucide";
import { TypingDots } from "../capture/LiveFeedback";
import { TranslationUnavailableNotice } from "./TranslationUnavailableNotice";
import { isServiceUnavailable } from "./translationUnavailable";

export type ServerTranslationStatusProps = {
  request: TranslationRequestResponse | undefined;
  /** When `request` was last read, to tell whether its retry pause is over. */
  readAt: number;
  error: unknown;
  isRetrying: boolean;
  onRetry: () => void;
};

type RefusalBody = { resetsAt?: string; maxCharacters?: number } | undefined;

/** What a refusal the person can act on says, or undefined for anything else. */
function useRefusalMessage(error: unknown): string | undefined {
  const t = useTranslations("videoStudy.translation.serverStatus.refused");
  const locale = useLocale();
  if (!ApiError.is(error)) return undefined;
  const body = error.body as RefusalBody;
  const time = body?.resetsAt ? formatDateTime(body.resetsAt, locale) : "";
  if (ApiError.is(error, TRANSLATION_DAILY_LIMIT_CODE)) return t("dailyLimit", { time });
  if (ApiError.is(error, TRANSLATION_TOO_LONG_CODE))
    return t("tooLong", { max: formatNumber(body?.maxCharacters ?? 0, locale) });
  return undefined;
}

/** One line under the language selectors while the server translates, or why it could not. */
export function ServerTranslationStatus({
  request,
  readAt,
  error,
  isRetrying,
  onRetry,
}: ServerTranslationStatusProps) {
  const t = useTranslations("videoStudy.translation.serverStatus");
  const locale = useLocale();
  const refusal = useRefusalMessage(error);
  const failureCode =
    request?.status === BACKEND_TRANSCRIPT_STATUSES.FAILED ? request.failureCode : undefined;
  if (refusal !== undefined) {
    return (
      <p role="alert" className="text-xs text-danger">
        {refusal}
      </p>
    );
  }
  // The platform's limit ends at a set time, so there is nothing to press before it.
  const isPlatformLimit = ApiError.is(error, TRANSLATION_PLATFORM_LIMIT_CODE);
  const retryAt = isPlatformLimit ? (error.body as RefusalBody)?.resetsAt : request?.retryAt;
  const isPaused = retryAt !== undefined && Date.parse(retryAt) > readAt;
  const retryFrom = isPaused ? t("retryFrom", { time: formatDateTime(retryAt, locale) }) : undefined;
  const retry = (
    <span className="shrink-0">
      <Button
        variant="secondary"
        size="sm"
        icon={<Icon icon={RefreshCw} size="sm" />}
        label={t("retry")}
        isLoading={isRetrying}
        isDisabled={isPaused}
        onClick={onRetry}
      />
    </span>
  );
  if (isServiceUnavailable(request, error)) {
    return (
      <TranslationUnavailableNotice>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-fg-muted">{retryFrom}</p>
          {isPlatformLimit ? null : retry}
        </div>
      </TranslationUnavailableNotice>
    );
  }
  if (failureCode !== undefined || error) {
    return (
      <div className="flex items-center justify-between gap-3">
        <p role="alert" className="text-xs text-danger">
          {failureCode ? t("failed.OUTPUT_INVALID") : t("requestError")}
          {retryFrom ? <span className="block text-fg-muted">{retryFrom}</span> : null}
        </p>
        {retry}
      </div>
    );
  }
  if (request?.status === BACKEND_TRANSCRIPT_STATUSES.READY) return null;
  return (
    <p aria-live="polite" className="flex items-center gap-2 text-xs text-fg-muted">
      <TypingDots />
      {t("pending")}
    </p>
  );
}
