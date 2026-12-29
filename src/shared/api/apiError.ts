import { HTTP_STATUS, PLATFORM_ERROR_CODES } from "@/shared/constants/http";
import type { ApiErrorBody } from "@/shared/types/api.types";

/** `ApiError.code` when the response carried no error body (proxy page, network failure). */
export const UNKNOWN_ERROR_CODE = "UNKNOWN";

/** `ApiError.status` when no HTTP response arrived at all. */
export const NETWORK_ERROR_STATUS = 0;

/**
 * The only error type the data layer throws. Branch on `code` through the owning entity's
 * `<DOMAIN>_ERRORS` constant, never a string literal; `status` is the coarse fallback.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly correlationId: string | undefined;
  readonly body: ApiErrorBody | undefined;

  /** The `Retry-After` of a throttled answer, when it carried one. */
  readonly retryAfterSeconds: number | undefined;

  constructor(message: string, status: number, body?: ApiErrorBody, retryAfterSeconds?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = body?.code ?? UNKNOWN_ERROR_CODE;
    this.correlationId = body?.correlationId;
    this.body = body;
    this.retryAfterSeconds = retryAfterSeconds;
  }

  /** Narrowing helper: `if (ApiError.is(err, AUTH_ERRORS.INVALID_CREDENTIALS)) ...` */
  static is(err: unknown, code?: string): err is ApiError {
    return err instanceof ApiError && (code === undefined || err.code === code);
  }
}

/** The server has switched this feature off. */
// `boolean` on purpose: an inferred type guard would narrow the caller's error away in the other branch.
export const isFeatureDisabled = (error: unknown): boolean =>
  ApiError.is(error, PLATFORM_ERROR_CODES.FEATURE_DISABLED);

/** A 404 that means "there is no such thing", not "the feature is switched off". */
export const isMissingResource = (error: unknown): boolean =>
  ApiError.is(error) && error.status === HTTP_STATUS.NOT_FOUND && !isFeatureDisabled(error);
