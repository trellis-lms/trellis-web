import { ApiError } from "@/shared/api/apiError";
import { HTTP_STATUS } from "@/shared/constants/http";
import { CAPTION_CONFLICT_CODE, CAPTION_ERRORS, CAPTION_KEY_ERRORS } from "./captionSources.constants";
import { toCaptionSourcesModel } from "./captionSources.mappers";
import type { CaptionError, CaptionKeyError, CaptionSourcesModel, Schemas } from "./captionSources.types";

export function captionErrorKey(cause: unknown): CaptionError {
  if (ApiError.is(cause, CAPTION_CONFLICT_CODE)) return CAPTION_ERRORS.CONFLICT;
  if (ApiError.is(cause) && cause.status === HTTP_STATUS.FORBIDDEN) return CAPTION_ERRORS.FORBIDDEN;
  return CAPTION_ERRORS.FAILURE;
}

/** What the other admin saved, as a refused save carries it; null when the answer came without it. */
export function captionConflictCurrent(cause: unknown): CaptionSourcesModel | null {
  if (!ApiError.is(cause, CAPTION_CONFLICT_CODE)) return null;
  const current = (cause.body as { current?: Schemas["CaptionSourcesView"] } | undefined)?.current;
  return current ? toCaptionSourcesModel(current) : null;
}

export function captionKeyErrorKey(cause: unknown): CaptionKeyError {
  if (ApiError.is(cause) && cause.status === HTTP_STATUS.FORBIDDEN) return CAPTION_KEY_ERRORS.FORBIDDEN;
  if (
    ApiError.is(cause) &&
    (cause.status === HTTP_STATUS.BAD_REQUEST || cause.status === HTTP_STATUS.UNPROCESSABLE_ENTITY)
  )
    return CAPTION_KEY_ERRORS.INVALID;
  return CAPTION_KEY_ERRORS.FAILURE;
}
