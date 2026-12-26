import { INBOX_KINDS, type InboxKind } from "@/entities/instructor/inbox/inbox.constants";
import type { InboxItemDto } from "./inbox.types";

/** REST paths of the signed-in person's own inbox; no request names a user. */
export const INBOX_API = {
  ITEMS: "/api/notification-inbox/items",
  ITEM_READ: "/api/notification-inbox/items/:itemId/read",
  UNREAD_COUNT: "/api/notification-inbox/unread-count",
  READ_UNTIL: "/api/notification-inbox/read-until",
  /** Server-sent events; `EventSource` opens it through the BFF's streaming route. */
  STREAM: "/api/notification-inbox/stream",
} as const;

/** Name of the stream's event. It only says that something changed; the items are read as usual. */
export const INBOX_CHANGED_EVENT = "inbox-changed";

/** The count is re-read this often and on focus, so a dropped stream heals within a minute. */
export const INBOX_COUNT_POLL_MS = 60_000;

/** A dropped stream is reopened after a delay that doubles up to the maximum. */
export const INBOX_RECONNECT_MS = { FIRST: 1_000, MAX: 60_000 } as const;

/**
 * The highest count printed as a number. The server counts one further before it answers `hasMore`,
 * so exactly one above this arrives as a plain count.
 */
export const INBOX_COUNT_CAP = 99;

/** The contract's kinds; a new one in the contract fails typecheck here until it has UI copy. */
export const INBOX_BACKEND_KINDS: Record<InboxItemDto["kind"], InboxKind> = {
  STUDENT_JOINED: INBOX_KINDS.STUDENT_JOINED,
  ROUND_OPENED: INBOX_KINDS.ROUND_OPENED,
  REMINDER: INBOX_KINDS.REMINDER,
  RESULT_RELEASED: INBOX_KINDS.RESULT_RELEASED,
  HAND_IN: INBOX_KINDS.HAND_IN,
  CLASS_POST: INBOX_KINDS.CLASS_POST,
  LIVE_CHALLENGE_OPEN: INBOX_KINDS.LIVE_CHALLENGE,
  DUE_DATE_CHANGED: INBOX_KINDS.DUE_DATE_CHANGED,
  ASSIGNMENT_CANCELLED: INBOX_KINDS.ASSIGNMENT_CANCELLED,
};
