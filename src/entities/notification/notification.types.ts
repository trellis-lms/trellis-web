import type { NotificationContentRequest } from "@/shared/api/generated/model/notificationContentRequest";
import type { NotificationView as NotificationViewDto } from "@/shared/api/generated/model/notificationView";
import type { NotificationPage as NotificationPageDto } from "@/shared/api/generated/model/notificationPage";
import type { NotificationSummary as NotificationSummaryDto } from "@/shared/api/generated/model/notificationSummary";
import type { components } from "@/shared/api/generated/openapi";
import type { NotificationAudience } from "./notification.constants";

/** A list row, exactly as the REST contract defines it (generated from contracts/openapi). */
export type NotificationListItem = NotificationSummaryDto;

/** One keyset page of the list. */
export type NotificationPage = NotificationPageDto;

/** How often a notice has been published (generated from contracts/openapi). */
export type NotificationStats = components["schemas"]["NotificationStatsResponse"];

/** What the detail screen shows: the notice with its publication statistics. */
export type NotificationDetail = NotificationViewDto & { stats: NotificationStats };

/** List filters; the cursor is managed by the infinite query, not part of the key. */
export type NotificationListParams = {
  first: number;
  query?: string;
  audience?: NotificationAudience;
};

/** The full notice REST returns, with the `version` that `If-Match` needs. */
export type NotificationView = NotificationViewDto;

/** What a manager writes: the body of create and update. */
export type NotificationContent = NotificationContentRequest;
