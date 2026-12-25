import { CLASS_ERROR_MESSAGES } from "@/entities/classes/classes.constants";

export const CLASS_POSTS_API = {
  POSTS: "/api/class-posts",
  POST: "/api/class-posts/:id",
  PUBLICATION: "/api/class-posts/:id/publication",
  PIN: "/api/class-posts/:id/pin",
  OF_CLASS: "/api/classes/:id/posts",
  MINE_OF_CLASS: "/api/me/classes/:id/posts",
  MINE: "/api/me/class-posts/:id",
} as const;

export const POST_STATES = { DRAFT: "DRAFT", PUBLISHED: "PUBLISHED" } as const;
export type PostState = (typeof POST_STATES)[keyof typeof POST_STATES];

/** The backend's limits, counted in characters as the user sees them. */
export const POST_LIMITS = { TITLE: 160, BODY: 10_000, CLASSES: 50, PINNED: 3 } as const;

export const POST_PAGE_SIZE = 10;

/** Backend codes that have their own sentence; everything else maps by status. */
export const CLASS_POST_ERROR_MESSAGES = {
  ...CLASS_ERROR_MESSAGES,
  CLASS_POST_NOT_FOUND: "classPosts.errors.notFound",
  CLASS_POST_ALREADY_PUBLISHED: "classPosts.errors.conflict",
  CLASS_POST_NOT_PUBLISHED: "classPosts.errors.conflict",
  CLASS_POST_PIN_LIMIT: "classPosts.errors.pinLimit",
  CLASS_VERSION_MISMATCH: "classPosts.errors.conflict",
} as const;
