import {
  archiveNotification,
  createNotification,
  getNotification,
  listNotifications,
  publishNotification,
  updateNotification,
} from "@/shared/api/generated/notification";
import { HTTP_HEADERS } from "@/shared/constants/http";
import { executeGraphql } from "@/shared/graphql/executeGraphql";
import { NotificationDetailDocument } from "./notification.graphql";
import type { NotificationContent, NotificationDetail, NotificationListParams } from "./notification.types";
import { NOTIFICATION_ERRORS } from "./notification.constants";
import { ApiError } from "@/shared/api/apiError";
import { HTTP_STATUS } from "@/shared/constants/http";

/** A notice's version is its strong ETag, so `If-Match` is the version in quotes. */
const ifMatch = (version: number) => `"${version}"`;

/**
 * Thin wrappers over the generated clients: the REST list (generated from OpenAPI) and the GraphQL
 * detail read model. No caching, no UI.
 */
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

  detail: async (notificationCode: string, signal?: AbortSignal): Promise<NotificationDetail> => {
    const { notification } = await executeGraphql(
      NotificationDetailDocument,
      { code: notificationCode },
      signal,
    );
    // The backend reports a hidden or missing notification as a NOT_FOUND error; a bare null means the same.
    if (!notification) {
      throw new ApiError("Notification not found", HTTP_STATUS.NOT_FOUND, {
        status: HTTP_STATUS.NOT_FOUND,
        code: NOTIFICATION_ERRORS.NOT_FOUND,
      });
    }
    return notification;
  },
};
