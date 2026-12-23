import {
  archiveNotification,
  createNotification,
  getNotification,
  listNotifications,
  publishNotification,
  updateNotification,
} from "@/shared/api/generated/notification";
import { get } from "@/shared/api/http";
import { HTTP_HEADERS } from "@/shared/constants/http";
import { NOTIFICATION_API } from "./notification.constants";
import type {
  NotificationContent,
  NotificationDetail,
  NotificationListParams,
  NotificationStats,
} from "./notification.types";

/** A notice's version is its strong ETag, so `If-Match` is the version in quotes. */
const ifMatch = (version: number) => `"${version}"`;

/** Thin wrappers over the REST calls generated from OpenAPI. No caching, no UI. */
export const notificationApi = {
  list: (
    { first, query, audience }: NotificationListParams,
    after: string | undefined,
    signal?: AbortSignal,
  ) => listNotifications({ first, after, query, audience }, { signal }),

  /** The REST view: carries the `version` an edit must send back. */
  view: (notificationCode: string, signal?: AbortSignal) => getNotification(notificationCode, { signal }),

  create: (content: NotificationContent, signal?: AbortSignal) => createNotification(content, { signal }),

  /** `version` is the one the manager edited; the backend answers 412 if someone changed the notice since. */
  update: (notificationCode: string, version: number, content: NotificationContent, signal?: AbortSignal) =>
    updateNotification(notificationCode, content, { [HTTP_HEADERS.IF_MATCH]: ifMatch(version) }, { signal }),

  publish: (notificationCode: string, idempotencyKey: string, signal?: AbortSignal) =>
    publishNotification(notificationCode, { [HTTP_HEADERS.IDEMPOTENCY_KEY]: idempotencyKey }, { signal }),

  archive: (notificationCode: string, signal?: AbortSignal) =>
    archiveNotification(notificationCode, { signal }),

  stats: (notificationCode: string, signal?: AbortSignal) =>
    get<NotificationStats>(NOTIFICATION_API.STATS, { pathParams: { notificationCode }, signal }),

  /** The detail screen needs both reads; either one failing fails the screen. */
  detail: async (notificationCode: string, signal?: AbortSignal): Promise<NotificationDetail> => {
    const [view, stats] = await Promise.all([
      notificationApi.view(notificationCode, signal),
      notificationApi.stats(notificationCode, signal),
    ]);
    return { ...view, stats };
  },
};
