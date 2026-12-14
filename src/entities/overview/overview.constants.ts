export const OVERVIEW_API = {
  OVERVIEW: "/api/mock/overview",
  RELATIONSHIPS: "/api/mock/overview/relationships",
} as const;
export const OVERVIEW_RELATIONSHIPS = {
  ALL: "all",
  OWNER: "owner",
  INSTRUCTOR: "instructor",
  STUDENT: "student",
  ORGANIZATION: "organization",
} as const;
export const OVERVIEW_STATES = {
  READY: "ready",
  LOADING: "loading",
  EMPTY: "empty",
  ERROR: "error",
  NOT_FOUND: "notFound",
} as const;
export const OVERVIEW_STATE_PARAM = "overviewState";
export const OVERVIEW_PAGE_SIZE = 20;
export const OVERVIEW_AGENDA_LIMIT = 5;
export const OVERVIEW_NEW_USER_ID = "u-new";
export const OVERVIEW_ERRORS = {
  UNAVAILABLE: "OVERVIEW_UNAVAILABLE",
  NOT_FOUND: "OVERVIEW_NOT_FOUND",
  INVALID_CURSOR: "OVERVIEW_INVALID_CURSOR",
} as const;
export const OVERVIEW_COURSE_STATUSES = {
  DRAFT: "draft",
  PUBLISHED: "published",
  ARCHIVED: "archived",
} as const;
/** The three statuses the teaching card counts, in display order. */
export const TEACHING_COURSE_STATUSES = [
  OVERVIEW_COURSE_STATUSES.DRAFT,
  OVERVIEW_COURSE_STATUSES.PUBLISHED,
  OVERVIEW_COURSE_STATUSES.ARCHIVED,
] as const;
/** A relationship row is a course or class the user is attached to; classes are "active". */
export const OVERVIEW_ROW_STATUSES = {
  DRAFT: "draft",
  PUBLISHED: "published",
  ACTIVE: "active",
} as const;
export const OVERVIEW_AREAS = { LEARNING: "learning", TEACHING: "teaching" } as const;
export const OVERVIEW_AGENDA_KINDS = {
  ASSIGNMENT: "assignment",
  GRADING: "grading",
  SESSION: "session",
  PREFLIGHT: "preflight",
} as const;
