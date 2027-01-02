import { ApiError } from "@/shared/api/apiError";
import { isValidationError } from "@/shared/api/errors";
import { HTTP_STATUS } from "@/shared/constants/http";
import { SEO_ERRORS, SEO_FIELD_ERRORS, SEO_FIELD_REASONS, SEO_FIELDS } from "./seo.constants";

export type SeoErrorKey = (typeof SEO_ERRORS)[keyof typeof SEO_ERRORS];
export type SeoFieldErrorKey = (typeof SEO_FIELD_ERRORS)[keyof typeof SEO_FIELD_ERRORS];
/** Keyed by the backend's field path, e.g. `extraMetaTags[0].key` or `locales.vi.title`. */
export type SeoFieldErrors = Readonly<Partial<Record<string, SeoFieldErrorKey>>>;

function formatError(field: string): SeoFieldErrorKey {
  if (field === SEO_FIELDS.GOOGLE || field === SEO_FIELDS.BING) return SEO_FIELD_ERRORS.VERIFICATION_FORMAT;
  if (field === SEO_FIELDS.SHARE_IMAGE) return SEO_FIELD_ERRORS.URL_FORMAT;
  if (field.endsWith(".key")) return SEO_FIELD_ERRORS.KEY_FORMAT;
  if (field.endsWith(".content")) return SEO_FIELD_ERRORS.CONTENT_FORMAT;
  return SEO_FIELD_ERRORS.INVALID;
}

function fieldErrorKey(field: string, code: string | undefined): SeoFieldErrorKey {
  switch (code) {
    case SEO_FIELD_REASONS.INVALID_FORMAT:
      return formatError(field);
    case SEO_FIELD_REASONS.REQUIRED:
      return SEO_FIELD_ERRORS.REQUIRED;
    case SEO_FIELD_REASONS.RESERVED:
      return SEO_FIELD_ERRORS.RESERVED;
    case SEO_FIELD_REASONS.TOO_LONG:
      return SEO_FIELD_ERRORS.TOO_LONG;
    case SEO_FIELD_REASONS.TOO_MANY:
      return SEO_FIELD_ERRORS.TOO_MANY;
    default:
      return SEO_FIELD_ERRORS.INVALID;
  }
}

export function seoFieldErrors(error: unknown): SeoFieldErrors {
  if (!(error instanceof ApiError) || !isValidationError(error)) return {};
  return Object.fromEntries(
    (error.body?.errors ?? []).map(({ field, code }) => [field, fieldErrorKey(field, code)]),
  );
}

/** Maps a failed save to the key of `adminAccess.seo.errors.*`. */
export function seoErrorKey(error: unknown): SeoErrorKey {
  if (error instanceof ApiError) {
    if (error.status === HTTP_STATUS.CONFLICT) return SEO_ERRORS.CONFLICT;
    if (error.status === HTTP_STATUS.FORBIDDEN) return SEO_ERRORS.FORBIDDEN;
  }
  return isValidationError(error) ? SEO_ERRORS.CHECK_FIELDS : SEO_ERRORS.FAILED;
}
