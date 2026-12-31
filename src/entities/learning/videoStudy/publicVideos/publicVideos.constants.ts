import type { components } from "@/shared/api/generated/openapi";

type Video = components["schemas"]["PublicVideoView"];

export const PUBLIC_VIDEO_PATHS = {
  LIST: "/api/videos/public",
  SECTIONS: "/api/videos/public/sections",
  HIDDEN: "/api/admin/videos/hidden",
  VISIBILITY: "/api/admin/videos/:videoId/visibility",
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
} as const satisfies Record<string, NonNullable<Video["topic"]>>;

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
/** Cards shown under each topic, and on the empty video page. */
export const PUBLIC_VIDEO_ROW_SIZE = 4;
/** The longest reason the backend keeps for a change of visibility. */
export const VISIBILITY_REASON_MAX_LENGTH = 500;
