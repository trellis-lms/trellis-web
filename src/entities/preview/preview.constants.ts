import type { ErrorMessageMap } from "@/shared/api/errors";
import type { PreviewSession, StartPreviewRequest } from "./preview.types";

/** REST paths of the domain; the mock backend matches these same patterns. */
export const PREVIEW_API = {
  START: "/api/previews",
  SESSION: "/api/previews/:id",
  LEARNER_COURSE: "/api/learn/courses/:code",
  CAPABILITIES: "/api/me/capabilities",
} as const;

/** Enum values come from the OpenAPI contract; typed from the generated schema, never retyped loosely. */
export const PREVIEW_AUDIENCES = {
  LEARNER: "LEARNER",
  INSTRUCTOR: "INSTRUCTOR",
} as const satisfies Record<PreviewSession["audience"], StartPreviewRequest["audience"]>;

export const PREVIEW_CONTENT_VERSIONS = {
  PUBLISHED: "PUBLISHED",
  DRAFT: "DRAFT",
} as const satisfies Record<PreviewSession["contentVersion"], PreviewSession["contentVersion"]>;

/** What a preview can be started on; `resourceType` of the request. */
export const PREVIEW_RESOURCE_TYPES = {
  COURSE: "course",
} as const;

/** Capability the backend reports at a course scope when the caller may start a preview there. */
export const PREVIEW_CAPABILITY = "course:preview";

/** Scope string of `GET /api/me/capabilities`, built in one place. */
export const courseScope = (courseId: string): string => `${PREVIEW_RESOURCE_TYPES.COURSE}:${courseId}`;

/** Backend `PlatformErrorCode` / `IdentityErrorCode` values the preview screens branch on. */
export const PREVIEW_ERRORS = {
  /** 410: unknown, ended, expired, someone else's or from another sign-in: one answer for all. */
  NOT_ACTIVE: "PREVIEW_NOT_ACTIVE",
  /** 403: an unsafe request was sent under the lens. */
  READ_ONLY: "PREVIEW_READ_ONLY",
  NOT_ALLOWED: "PREVIEW_NOT_ALLOWED",
} as const;

export const PREVIEW_ERROR_MESSAGES: ErrorMessageMap = {
  [PREVIEW_ERRORS.NOT_ACTIVE]: "preview.errors.notActive",
  [PREVIEW_ERRORS.READ_ONLY]: "preview.errors.readOnly",
  [PREVIEW_ERRORS.NOT_ALLOWED]: "preview.errors.notAllowed",
};

/** Root of every cache key this domain owns: nothing here shares a prefix with `/learn` data. */
export const PREVIEW_QUERY_ROOT = "preview";

/** Parts of the course a lens cannot reach (they need a global scope), shown as unavailable. */
export const PREVIEW_UNAVAILABLE_SECTIONS = ["videoStudy", "assessments", "progress"] as const;
export type PreviewUnavailableSection = (typeof PREVIEW_UNAVAILABLE_SECTIONS)[number];
