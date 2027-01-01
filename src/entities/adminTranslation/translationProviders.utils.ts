import { ApiError } from "@/shared/api/apiError";
import { HTTP_STATUS } from "@/shared/constants/http";
import {
  TRANSLATION_ERRORS,
  TRANSLATION_KEY_ERRORS,
  TRANSLATION_LIMIT_STATES,
  TRANSLATION_PROVIDER_CONFLICT_CODE,
  TRANSLATION_PROVIDER_KEY_MISSING_CODE,
  TRANSLATION_PROVIDER_STATES,
  TRANSLATION_TEST_ERRORS,
  TRANSLATION_TEST_FIELD_ERRORS,
} from "./translationProviders.constants";
import { toTranslationProvidersModel } from "./translationProviders.mappers";
import type {
  Schemas,
  TranslationError,
  TranslationKeyError,
  TranslationProviderSetting,
  TranslationProviderState,
  TranslationProviderStatus,
  TranslationProvidersModel,
  TranslationTestError,
} from "./translationProviders.types";

const isRefusedInput = (cause: unknown) =>
  ApiError.is(cause) &&
  (cause.status === HTTP_STATUS.BAD_REQUEST || cause.status === HTTP_STATUS.UNPROCESSABLE_ENTITY);

export function translationErrorKey(cause: unknown): TranslationError {
  if (ApiError.is(cause, TRANSLATION_PROVIDER_CONFLICT_CODE)) return TRANSLATION_ERRORS.CONFLICT;
  if (ApiError.is(cause) && cause.status === HTTP_STATUS.FORBIDDEN) return TRANSLATION_ERRORS.FORBIDDEN;
  if (isRefusedInput(cause)) return TRANSLATION_ERRORS.INVALID;
  return TRANSLATION_ERRORS.FAILURE;
}

export function translationKeyErrorKey(cause: unknown): TranslationKeyError {
  if (ApiError.is(cause) && cause.status === HTTP_STATUS.FORBIDDEN) return TRANSLATION_KEY_ERRORS.FORBIDDEN;
  if (isRefusedInput(cause)) return TRANSLATION_KEY_ERRORS.INVALID;
  return TRANSLATION_KEY_ERRORS.FAILURE;
}

export function translationTestErrorKey(cause: unknown): TranslationTestError {
  if (ApiError.is(cause, TRANSLATION_PROVIDER_KEY_MISSING_CODE)) return TRANSLATION_TEST_ERRORS.NO_KEY;
  if (ApiError.is(cause) && cause.status === HTTP_STATUS.TOO_MANY_REQUESTS)
    return TRANSLATION_TEST_ERRORS.TOO_MANY;
  if (ApiError.is(cause) && isRefusedInput(cause)) {
    const field = cause.body?.errors?.[0]?.field ?? "";
    return TRANSLATION_TEST_FIELD_ERRORS[field] ?? TRANSLATION_TEST_ERRORS.INVALID;
  }
  return TRANSLATION_TEST_ERRORS.FAILURE;
}

/** What the other admin saved, as a refused save carries it; null when the answer came without it. */
export function translationConflictCurrent(cause: unknown): TranslationProvidersModel | null {
  if (!ApiError.is(cause, TRANSLATION_PROVIDER_CONFLICT_CODE)) return null;
  const current = (cause.body as { current?: Schemas["TranslationProvidersView"] } | undefined)?.current;
  return current ? toTranslationProvidersModel(current) : null;
}

export function translationProviderState(
  status: TranslationProviderStatus,
  enabled: boolean,
): TranslationProviderState {
  if (status.needsKey && !status.saved) return TRANSLATION_PROVIDER_STATES.NO_KEY;
  if (status.isRejected) return TRANSLATION_PROVIDER_STATES.REJECTED;
  if (!enabled) return TRANSLATION_PROVIDER_STATES.OFF;
  if (status.characters?.isCapReached) return TRANSLATION_PROVIDER_STATES.CAP_REACHED;
  return status.limit ? TRANSLATION_LIMIT_STATES[status.limit.kind] : TRANSLATION_PROVIDER_STATES.ACTIVE;
}

/** The lines with something on them, as the server cuts a pasted text. */
export const translationPreviewLines = (text: string): string[] =>
  text
    .split(/\r\n|\r|\n/)
    .map((line) => line.trim())
    .filter(Boolean);

export function moveTranslationProvider(
  settings: readonly TranslationProviderSetting[],
  index: number,
  direction: number,
): TranslationProviderSetting[] {
  const next = [...settings];
  const [moved] = next.splice(index, 1);
  if (moved) next.splice(index + direction, 0, moved);
  return next;
}
