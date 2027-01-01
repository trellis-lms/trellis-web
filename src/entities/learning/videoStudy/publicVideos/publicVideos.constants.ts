import type { components } from "@/shared/api/generated/openapi";

type Video = components["schemas"]["PublicVideoView"];
type Sorting = components["schemas"]["VideoSortingView"];
type Topic = components["schemas"]["PublicVideoSectionView"]["topic"];

export const PUBLIC_VIDEO_PATHS = {
  LIST: "/api/videos/public",
  SECTIONS: "/api/videos/public/sections",
  HIDDEN: "/api/admin/videos/hidden",
  VISIBILITY: "/api/admin/videos/:videoId/visibility",
  TO_REVIEW: "/api/admin/videos/review",
  SORTING: "/api/admin/videos/sorting",
  GROUPS: "/api/admin/videos/:videoId/groups",
  SORT_AGAIN: "/api/admin/videos/:videoId/sort",
} as const;

export const PUBLIC_VIDEO_KINDS = {
  TALK: "TALK",
  INTERVIEW: "INTERVIEW",
  NEWS: "NEWS",
  VLOG: "VLOG",
  LESSON: "LESSON",
  STORY: "STORY",
  SONG: "SONG",
} as const satisfies Record<string, NonNullable<Video["kind"]>>;

export const PUBLIC_VIDEO_TOPICS = {
  FEELINGS: "FEELINGS",
  CHARACTER: "CHARACTER",
  PEOPLE: "PEOPLE",
  HOME: "HOME",
  FOOD: "FOOD",
  CLOTHES: "CLOTHES",
  HEALTH: "HEALTH",
  SCHOOL: "SCHOOL",
  WORK: "WORK",
  MONEY: "MONEY",
  TRAVEL: "TRAVEL",
  NATURE: "NATURE",
  ANIMALS: "ANIMALS",
  ARTS: "ARTS",
  SPORTS: "SPORTS",
  TECHNOLOGY: "TECHNOLOGY",
  LAW: "LAW",
  CULTURE: "CULTURE",
  /** The videos no topic was found for. */
  OTHER: "OTHER",
} as const satisfies Record<string, Topic>;

export const PUBLIC_VIDEO_LEVELS = {
  A1: "A1",
  A2: "A2",
  B1: "B1",
  B2: "B2",
  C1: "C1",
  C2: "C2",
} as const satisfies Record<string, NonNullable<Video["level"]>>;

export const PUBLIC_VIDEO_LENGTHS = {
  SHORT: "SHORT",
  MEDIUM: "MEDIUM",
  LONG: "LONG",
} as const satisfies Record<string, NonNullable<Video["lengthBand"]>>;

export const PUBLIC_VIDEO_CAPTIONS = {
  MANUAL: "MANUAL",
  GENERATED: "GENERATED",
} as const satisfies Record<string, Video["captionKind"]>;

export const PUBLIC_VIDEO_SORTS = {
  POPULAR: "POPULAR",
  NEWEST: "NEWEST",
  SHORTEST: "SHORTEST",
} as const satisfies Record<string, string>;
export type PublicVideoSort = (typeof PUBLIC_VIDEO_SORTS)[keyof typeof PUBLIC_VIDEO_SORTS];

export const PUBLIC_VIDEO_PAGE_SIZE = 10;
/** A library page fills four, three, two or one column evenly. */
export const PUBLIC_LIBRARY_PAGE_SIZE = 24;
/** The most the backend returns at once: the candidates suggestions are picked from. */
export const PUBLIC_SUGGESTION_POOL_SIZE = 100;
/** Cards shown under each topic, and on the empty video page. */
export const PUBLIC_VIDEO_ROW_SIZE = 4;
/** The longest reason the backend keeps for a change of visibility. */
export const VISIBILITY_REASON_MAX_LENGTH = 500;

export const VIDEO_SORT_OUTCOMES = {
  SORTED: "SORTED",
  GUESSED: "GUESSED",
  NOT_SORTABLE: "NOT_SORTABLE",
  FAILED: "FAILED",
} as const satisfies Record<string, NonNullable<Sorting["outcome"]>>;

export const VIDEO_GROUP_CHOICES = {
  AUTOMATIC: "AUTOMATIC",
  ADMIN: "ADMIN",
} as const satisfies Record<string, Sorting["topicChoice"]>;

/** The refusal of a second request while one is still out. */
export const VIDEO_SORT_RUNNING_CODE = "VIDEO_PUBLIC_SORT_RUNNING";
/** How often an unanswered sorting request is read again. */
export const VIDEO_SORTING_POLL_MS = 5_000;
