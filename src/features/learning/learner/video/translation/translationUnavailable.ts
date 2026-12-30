import type { TranslationRequestResponse } from "@/entities/learning/videoStudy/videoStudy.api";
import {
  BACKEND_TRANSCRIPT_STATUSES,
  TRANSLATION_DAILY_LIMIT_CODE,
  TRANSLATION_FAILURE_CODES,
  TRANSLATION_PLATFORM_LIMIT_CODE,
  TRANSLATION_TOO_LONG_CODE,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import { ApiError } from "@/shared/api/apiError";

/**
 * Whether the server cannot translate for reasons the person can do nothing about: its providers
 * fail or are not set up, or the platform's own daily limit is used up. Their own limit, a video
 * that is too long and a translation that came out wrong are not this, since they can act on those.
 */
export function isServiceUnavailable(
  request: TranslationRequestResponse | undefined,
  error: unknown,
): boolean {
  if (ApiError.is(error, TRANSLATION_DAILY_LIMIT_CODE) || ApiError.is(error, TRANSLATION_TOO_LONG_CODE))
    return false;
  if (ApiError.is(error, TRANSLATION_PLATFORM_LIMIT_CODE)) return true;
  if (request?.status !== BACKEND_TRANSCRIPT_STATUSES.FAILED) return false;
  return (
    request.failureCode === TRANSLATION_FAILURE_CODES.UPSTREAM_ERROR ||
    request.failureCode === TRANSLATION_FAILURE_CODES.NOT_CONFIGURED
  );
}
