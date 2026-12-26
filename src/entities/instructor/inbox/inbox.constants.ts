/** What an inbox item is about; each value is also an i18n key segment. */
export const INBOX_KINDS = {
  STUDENT_JOINED: "studentJoined",
  HAND_IN: "handIn",
  ROUND_OPENED: "roundOpened",
  RESULT_RELEASED: "resultReleased",
  REMINDER: "reminder",
  CLASS_POST: "classPost",
  DUE_DATE_CHANGED: "dueDateChanged",
  ASSIGNMENT_CANCELLED: "assignmentCancelled",
  LIVE_CHALLENGE: "liveChallenge",
  NEW_MESSAGE: "newMessage",
  /** A notice the platform admins posted to everyone (or to staff). */
  NOTICE: "notice",
  /** A kind the backend sends that this build does not know yet. */
  OTHER: "other",
} as const;
export type InboxKind = (typeof INBOX_KINDS)[keyof typeof INBOX_KINDS];

export const INBOX_LIMITS = { REMINDER: 500 } as const;

/** How many items the bell's popover lists; the page lists them all. */
export const INBOX_LATEST = 8;

/** Posted notices the bell asks for: recent ones only, the notices page keeps the rest. */
export const INBOX_NOTICES = 20;

/** The page groups items by how long ago they happened; each value is also an i18n key segment. */
export const INBOX_DAY_GROUPS = { TODAY: "today", WEEK: "week", EARLIER: "earlier" } as const;
export type InboxDayGroup = (typeof INBOX_DAY_GROUPS)[keyof typeof INBOX_DAY_GROUPS];
/** "This week" on the page means the last seven days. */
export const INBOX_WEEK_DAYS = 7;
/** Items per page on the inbox page. */
export const INBOX_PAGE_SIZE = 10;
/** The page's read filter; each value is also an i18n key segment. */
export const INBOX_READ_FILTERS = { ALL: "all", UNREAD: "unread" } as const;
export type InboxReadFilter = (typeof INBOX_READ_FILTERS)[keyof typeof INBOX_READ_FILTERS];
