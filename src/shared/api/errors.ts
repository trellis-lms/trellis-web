"use client";

import { useTranslations } from "next-intl";
import { useCallback } from "react";
import type { MessageKey } from "@/i18n/i18n.types";
import { ApiError, isFeatureDisabled, NETWORK_ERROR_STATUS } from "@/shared/api/apiError";
import { HTTP_STATUS, PLATFORM_ERROR_CODES, PROBLEM_TYPES } from "@/shared/constants/http";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";

/**
 * Turning any thrown value into a message the user may see.
 *
 * Rule (taken from DataHub's error handling): the server's own text is shown only for a
 * validation problem, whose detail is written for the user. Every other message may carry
 * server internals, so it is replaced by copy chosen from the error code or the HTTP status.
 */

/** Per-code messages an entity owns, e.g. `AUTH_ERROR_MESSAGES` in `auth.constants.ts`. */
export type ErrorMessageMap = Readonly<Partial<Record<string, MessageKey>>>;

const STATUS_MESSAGES: ReadonlyArray<readonly [number, MessageKey]> = [
  [NETWORK_ERROR_STATUS, "errors.network"],
  [HTTP_STATUS.UNAUTHORIZED, "errors.unauthorized"],
  [HTTP_STATUS.FORBIDDEN, "errors.forbidden"],
  [HTTP_STATUS.NOT_FOUND, "errors.notFound"],
  [HTTP_STATUS.CONFLICT, "errors.conflict"],
  [HTTP_STATUS.TOO_MANY_REQUESTS, "errors.rateLimited"],
];

const SECONDS_PER_MINUTE = 60;
/** A longer wait reads better in minutes. */
const LONGEST_WAIT_IN_SECONDS = 90;

export function isValidationError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.status === HTTP_STATUS.BAD_REQUEST || error.status === HTTP_STATUS.UNPROCESSABLE_ENTITY) &&
    error.body?.type === PROBLEM_TYPES.VALIDATION
  );
}

/** Translator shape accepted here; next-intl's root `useTranslations()` satisfies it. */
type Translate = (key: MessageKey, values?: Record<string, string | number>) => string;

export type ApiErrorMessageOptions = {
  codeMessages?: ErrorMessageMap;
  /** Localize known validation codes ahead of the server-provided detail. */
  validationMessages?: ErrorMessageMap;
  /** Used when nothing more specific matches. Defaults to `errors.generic`. */
  fallback?: MessageKey;
};

export function getApiErrorMessage(
  error: unknown,
  t: Translate,
  options: ApiErrorMessageOptions = {},
): string {
  const fallback = t(options.fallback ?? "errors.generic");
  if (!(error instanceof ApiError)) return fallback;

  if (isValidationError(error)) {
    // Use the validator's detail for codes without an explicit translation.
    const message = options.validationMessages?.[error.code];
    return message ? t(message) : error.body?.detail?.trim() || t("errors.validation");
  }
  const byCode = options.codeMessages?.[error.code];
  if (byCode) return t(byCode);
  if (isFeatureDisabled(error)) return t("errors.featureDisabled");

  if (error.status >= HTTP_STATUS.INTERNAL_SERVER_ERROR) {
    return error.correlationId
      ? t("errors.serverWithReference", { reference: error.correlationId })
      : t("errors.server");
  }
  if (error.status === HTTP_STATUS.TOO_MANY_REQUESTS && error.retryAfterSeconds) {
    const seconds = error.retryAfterSeconds;
    return seconds < LONGEST_WAIT_IN_SECONDS
      ? t("errors.rateLimitedSeconds", { seconds })
      : t("errors.rateLimitedMinutes", { minutes: Math.ceil(seconds / SECONDS_PER_MINUTE) });
  }
  const byStatus = STATUS_MESSAGES.find(([status]) => status === error.status)?.[1];
  return byStatus ? t(byStatus) : fallback;
}

/**
 * Returns `handleApiError(error, options)`: shows the mapped message as an error toast.
 * Use it in mutation `onError`; for whole-page failures render `ErrorState` with
 * `getApiErrorMessage` instead.
 */
export function useApiErrorHandler(): (error: unknown, options?: ApiErrorMessageOptions) => void {
  const t = useTranslations();
  const showToast = useAppToast();
  return useCallback(
    (error: unknown, options?: ApiErrorMessageOptions) => {
      // The gate swaps the whole page for the maintenance notice; a toast per failed call would pile up behind it.
      if (error instanceof ApiError && error.code === PLATFORM_ERROR_CODES.MAINTENANCE_MODE) return;
      showToast({ body: getApiErrorMessage(error, t as Translate, options), tone: TOAST_TONES.ERROR });
    },
    [t, showToast],
  );
}
