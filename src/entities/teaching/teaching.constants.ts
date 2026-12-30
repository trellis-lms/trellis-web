import type { components } from "@/shared/api/generated/openapi";
import type { ErrorMessageMap } from "@/shared/api/errors";

/** The caller's own teaching role (backend `MyTeachingController`). */
export const MY_TEACHING_PATH = "/api/me/teaching";

export type TeachingStatus = components["schemas"]["MyTeachingView"]["status"];

export const TEACHING_STATUS = {
  TEACHING: "TEACHING",
  AVAILABLE: "AVAILABLE",
  SWITCHED_OFF: "SWITCHED_OFF",
  REMOVED: "REMOVED",
} as const satisfies Record<string, TeachingStatus>;

export const TEACHING_ERRORS = {
  DISABLED: "TEACHING_START_DISABLED",
  REMOVED: "TEACHING_REMOVED",
} as const;

export const TEACHING_ERROR_MESSAGES: ErrorMessageMap = {
  [TEACHING_ERRORS.DISABLED]: "auth.teaching.askAdmin",
  [TEACHING_ERRORS.REMOVED]: "auth.teaching.askAdmin",
};
