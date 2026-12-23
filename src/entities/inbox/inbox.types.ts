import type { InboxItem } from "@/entities/instructor/inbox/inbox.types";
import type { components } from "@/shared/api/generated/openapi";

export type InboxItemDto = components["schemas"]["InboxItemResponse"];
export type InboxPageDto = components["schemas"]["InboxPage"];
export type InboxUnreadCount = components["schemas"]["UnreadCountView"];
export type InboxReadUntil = components["schemas"]["ReadUntilRequest"];

export type InboxListParams = {
  first: number;
  unread?: boolean;
  kind?: InboxItemDto["kind"];
};

/** A server item in the shape the shared row draws. */
export type InboxEntry = InboxItem & { isUnread: boolean };
