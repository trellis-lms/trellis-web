import { PLATFORM_ERROR_CODES } from "@/shared/constants/http";

export const MAINTENANCE_PATH = "/api/platform/maintenance";
export const MAINTENANCE_LIMITS = { TITLE: 120, MESSAGE: 1000 } as const;

/** Keys of `adminAccess.maintenance.errors.*`. */
export const MAINTENANCE_ERRORS = {
  FORBIDDEN: "forbidden",
  CONFLICT: "conflict",
  REQUIRED: "required",
  FAILED: "failed",
} as const;

export const MAINTENANCE_ERROR_CODES = {
  MODE: PLATFORM_ERROR_CODES.MAINTENANCE_MODE,
} as const;

/** The state changes rarely; a minute keeps an open tab honest without hammering the backend. */
export const MAINTENANCE_POLL_MS = 60_000;
/** A focus event must not refetch a value that is still fresh. */
export const MAINTENANCE_STALE_MS = 30_000;

/** Matches the backend's `Cache-Control: max-age=5` on the status endpoint, so the server never reads staler data than a browser would. */
export const MAINTENANCE_SERVER_REVALIDATE_SECONDS = 5;
