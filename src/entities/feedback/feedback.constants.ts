import type { ErrorMessageMap } from "@/shared/api/errors";
import type { components } from "@/shared/api/generated/openapi";

export const FEEDBACK_API = {
  SEND: "/api/feedback",
  ADMIN_LIST: "/api/admin/feedback",
  ADMIN_STATE: "/api/admin/feedback/:id/state",
} as const;

export const FEEDBACK_KINDS = {
  PROBLEM: "PROBLEM",
  IDEA: "IDEA",
  OTHER: "OTHER",
} as const satisfies Record<string, components["schemas"]["SendFeedbackRequest"]["kind"]>;

export const FEEDBACK_STATES = {
  NEW: "NEW",
  SEEN: "SEEN",
  DONE: "DONE",
} as const satisfies Record<string, components["schemas"]["AdminFeedbackView"]["state"]>;

/** The backend counts UTF-16 units, as `String.length` does. */
export const FEEDBACK_MESSAGE_MAX_LENGTH = 2000;
export const FEEDBACK_PAGE_PATH_MAX_LENGTH = 500;
export const FEEDBACK_SEARCH_MAX_LENGTH = 200;
export const FEEDBACK_PAGE_SIZE = 20;
export const FEEDBACK_SEARCH_DEBOUNCE_MS = 300;

/** Query parameters of the administrator's list, in the page address and on the API. */
export const FEEDBACK_QUERY = {
  SEARCH: "q",
  KIND: "kind",
  STATE: "state",
} as const;

export const FEEDBACK_ERRORS = {
  VERSION_MISMATCH: "FEEDBACK_VERSION_MISMATCH",
  IDEMPOTENCY_IN_PROGRESS: "IDEMPOTENCY_IN_PROGRESS",
} as const;

export const FEEDBACK_ERROR_MESSAGES: ErrorMessageMap = {
  [FEEDBACK_ERRORS.IDEMPOTENCY_IN_PROGRESS]: "feedback.send.stillSending",
};
