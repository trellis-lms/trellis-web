/** Filter keys of the manager's notice list. */
export const NOTICE_FILTERS = {
  STATUS: "status",
  SEVERITY: "severity",
  AUDIENCE: "audience",
  CREATED_AT: "createdAt",
} as const;

/** What a manager can do to one row; also the i18n segment of its button label. */
export const NOTICE_ACTIONS = {
  EDIT: "edit",
  PUBLISH: "publish",
  ARCHIVE: "archive",
} as const;
export type NoticeAction = (typeof NOTICE_ACTIONS)[keyof typeof NOTICE_ACTIONS];

/** Table column keys; each is also the i18n segment of its header. */
export const NOTICE_COLUMNS = {
  TITLE: "title",
  STATUS: "status",
  SEVERITY: "severity",
  AUDIENCE: "audience",
  CREATED_AT: "createdAt",
  PUBLISHED_AT: "publishedAt",
  ACTIONS: "actions",
} as const;

/** The code is the row's identity: the only key the backend uses for a notice. */
export const NOTICE_ROW_ID = "code";

/** Keeps a long title readable before the table starts to scroll sideways. */
export const NOTICE_TITLE_MIN_WIDTH = 220;
/** Fits a date and the "who gets it" header on one line. */
export const NOTICE_TEXT_MIN_WIDTH = 144;
export const NOTICE_DIALOG_WIDTH = "36rem";
/** The search fills its wrapper, which is full width on a phone and 18rem from `sm` up. */
export const NOTICE_SEARCH_WIDTH = "100%";
export const NOTICE_BODY_ROWS = 6;
export const NOTICE_SEARCH_INPUT_TYPE = "search";
export const NOTICE_SKELETON_ROWS = 6;
