"use client";
import type { Ref } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { useLogout } from "@/entities/auth/auth.queries";
import { ATTEMPT_ERROR_CODES, type DeviceConflictCode } from "@/entities/examAttempts/examAttempts.constants";
import { CircleAlert } from "@/ui/icons/lucide";

/**
 * Why this browser may not write the paper, and what to do next. A guest has no account to sign
 * out of.
 */
export function DeviceConflictNotice({
  code,
  isGuest = false,
  hasUnsaved = false,
  onRetry,
  isRetrying = false,
  retryRef,
  backHref,
}: {
  code: DeviceConflictCode;
  isGuest?: boolean;
  /** Answers only this page holds: closing it would lose them. */
  hasUnsaved?: boolean;
  onRetry?: (() => void) | undefined;
  isRetrying?: boolean;
  retryRef?: Ref<HTMLButtonElement> | undefined;
  backHref?: string | undefined;
}) {
  const t = useTranslations("examRounds.attempt.device"),
    logout = useLogout();
  const isMismatch = code === ATTEMPT_ERROR_CODES.DEVICE_MISMATCH;
  return (
    <div
      role="alert"
      className="flex min-w-0 flex-col gap-3 rounded-card border border-warning bg-warning-subtle p-4 text-sm"
    >
      <div className="flex min-w-0 items-start gap-2">
        <Icon icon={CircleAlert} size="sm" className="mt-0.5 shrink-0" />
        <div className="min-w-0 space-y-1 break-words">
          <h2 className="font-semibold">{t(isMismatch ? "mismatchTitle" : "inUseTitle")}</h2>
          <p>{t(isMismatch ? "mismatchNext" : "inUseNext")}</p>
          {isMismatch ? <p className="text-fg-muted">{t("mismatchKept")}</p> : null}
          {hasUnsaved ? <p className="font-medium">{t("unsaved")}</p> : null}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {onRetry ? (
          <Button
            ref={retryRef}
            size="sm"
            variant="primary"
            label={t("retry")}
            isLoading={isRetrying}
            onClick={onRetry}
          />
        ) : null}
        {isMismatch && !isGuest ? (
          <Button
            size="sm"
            variant="secondary"
            label={t("signOut")}
            isLoading={logout.isPending}
            onClick={() => logout.mutate()}
          />
        ) : null}
        {backHref ? <Button size="sm" variant="ghost" label={t("back")} href={backHref} /> : null}
      </div>
    </div>
  );
}
