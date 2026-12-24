import type { ErrorMessageMap } from "@/shared/api/errors";
import { NotificationSummaryAudience } from "@/shared/api/generated/model/notificationSummaryAudience";
import { NotificationSummarySeverity } from "@/shared/api/generated/model/notificationSummarySeverity";
import { NotificationSummaryStatus } from "@/shared/api/generated/model/notificationSummaryStatus";

/** REST paths of the domain; the generated client builds the same URLs. The mock backend matches these. */
export const NOTIFICATION_API = {
  LIST: "/api/notifications",
  DETAIL: "/api/notifications/:notificationCode",
  STATS: "/api/notifications/:notificationCode/stats",
  PUBLISH: "/api/notifications/:notificationCode/publish",
  ARCHIVE: "/api/notifications/:notificationCode/archive",
} as const;

/** Query-string names the list endpoint accepts besides the cursor (`first`, `after`). */
export const NOTIFICATION_QUERY = {
  SEARCH: "query",
  AUDIENCE: "audience",
  STATUS: "status",
  SEVERITY: "severity",
  CREATED_FROM: "createdFrom",
  CREATED_TO: "createdTo",
} as const;

/** Enum values come from the OpenAPI contract (generated); never retype them. */
export const NOTIFICATION_SEVERITIES = NotificationSummarySeverity;
export type NotificationSeverity = (typeof NOTIFICATION_SEVERITIES)[keyof typeof NOTIFICATION_SEVERITIES];

/**
 * Who may read a published notification. STAFF notifications need `notification:read-staff`; anyone else gets 404,
 * not 403, so the UI cannot reveal they exist.
 */
export const NOTIFICATION_AUDIENCES = NotificationSummaryAudience;
export type NotificationAudience = (typeof NOTIFICATION_AUDIENCES)[keyof typeof NOTIFICATION_AUDIENCES];

/** Readers only ever see PUBLISHED; managers also see DRAFT and ARCHIVED. */
export const NOTIFICATION_STATUSES = NotificationSummaryStatus;
export type NotificationStatus = (typeof NOTIFICATION_STATUSES)[keyof typeof NOTIFICATION_STATUSES];

/** Backend `NotificationErrorCode` values (problem `code`). */
export const NOTIFICATION_ERRORS = {
  NOT_FOUND: "NOTIFICATION_NOT_FOUND",
  /** The status change is not allowed from the current status (409). */
  INVALID_TRANSITION: "NOTIFICATION_INVALID_TRANSITION",
  /** `If-Match` names an older version: someone else changed the notice (412). */
  VERSION_MISMATCH: "NOTIFICATION_VERSION_MISMATCH",
  /** `If-Match` is not an ETag this API returned (400). */
  INVALID_PRECONDITION: "NOTIFICATION_INVALID_PRECONDITION",
} as const;

export const NOTIFICATION_ERROR_MESSAGES: ErrorMessageMap = {
  [NOTIFICATION_ERRORS.NOT_FOUND]: "notification.errors.notFound",
  [NOTIFICATION_ERRORS.INVALID_TRANSITION]: "notification.errors.invalidTransition",
  [NOTIFICATION_ERRORS.VERSION_MISMATCH]: "notification.errors.versionMismatch",
  [NOTIFICATION_ERRORS.INVALID_PRECONDITION]: "notification.errors.invalidPrecondition",
};

/**
 * What a manager may offer when composing. The contract also has CRITICAL, but the product has no urgent
 * level, so the compose form never offers it; the badge still renders one if the backend sends it.
 */
export const NOTIFICATION_COMPOSE_SEVERITIES = [
  NOTIFICATION_SEVERITIES.INFO,
  NOTIFICATION_SEVERITIES.WARNING,
] as const;

/** Backend limits (`NotificationContent`): checked in the form so a long text is not sent to be refused. */
export const NOTIFICATION_TITLE_MAX = 200;
export const NOTIFICATION_BODY_MAX = 20_000;

export const NOTIFICATION_PAGE_SIZE = 10;
