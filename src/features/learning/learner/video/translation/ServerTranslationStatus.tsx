"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { BACKEND_TRANSCRIPT_STATUSES } from "@/entities/learning/videoStudy/videoStudy.constants";
import type { TranslationRequestResponse } from "@/entities/learning/videoStudy/videoStudy.api";
import { RefreshCw } from "@/ui/icons/lucide";
import { TypingDots } from "../capture/LiveFeedback";

export type ServerTranslationStatusProps = {
  request: TranslationRequestResponse | undefined;
  isError: boolean;
  isRetrying: boolean;
  onRetry: () => void;
};

/** One line under the language selectors while the server translates, or why it could not. */
export function ServerTranslationStatus({
  request,
  isError,
  isRetrying,
  onRetry,
}: ServerTranslationStatusProps) {
  const t = useTranslations("videoStudy.translation.serverStatus");
  const failureCode =
    request?.status === BACKEND_TRANSCRIPT_STATUSES.FAILED ? request.failureCode : undefined;
  if (failureCode !== undefined || isError) {
    return (
      <div className="flex items-center justify-between gap-3">
        <p role="alert" className="text-xs text-danger">
          {failureCode ? t(`failed.${failureCode}`) : t("requestError")}
        </p>
        <Button
          variant="secondary"
          size="sm"
          icon={<Icon icon={RefreshCw} size="sm" />}
          label={t("retry")}
          isLoading={isRetrying}
          onClick={onRetry}
        />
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
