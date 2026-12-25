import { ATTEMPT_ERROR_MESSAGES } from "@/entities/examAttempts/examAttempts.constants";
import { ApiError } from "@/shared/api/apiError";
import type { ExamLinkState, ExamLinkViewer } from "./examLinks.types";

export const EXAM_LINKS_API = {
  ROUND_LINK: "/api/exam-rounds/:id/link",
  REPLACE: "/api/exam-rounds/:id/link/replacement",
  LINK: "/api/me/exam-links/:code",
  START: "/api/me/exam-links/:code/attempts",
  GUEST_LINK: "/api/guest/exam-links/:code",
  GUESTS: "/api/guest/exam-links/:code/guests",
  /** Answered by the web host itself: the key lives in its cookie. */
  GUEST_KEY: "/api/guest/exam-links/:code/key",
  GUEST_START: "/api/guest/exam-links/:code/attempts",
} as const;

export const EXAM_LINK_STATES = {
  NOT_YET: "NOT_YET",
  OPEN: "OPEN",
  CLOSED: "CLOSED",
} as const satisfies Record<string, ExamLinkState>;

export const EXAM_LINK_VIEWERS = {
  OWNER: "OWNER",
  NEW: "NEW",
  SEATED: "SEATED",
} as const satisfies Record<string, ExamLinkViewer>;

/** The refusals of a start through a link: the ones of any start, and the link's own. */
export const EXAM_LINK_ERROR_MESSAGES = {
  ...ATTEMPT_ERROR_MESSAGES,
  EXAM_LINK_NOT_FOUND: "examLink.notFoundNote",
  ATTEMPT_LINK_CLOSED: "examLink.errors.linkClosed",
  EXAM_GUEST_LIMIT_REACHED: "examLink.errors.guestLimit",
  EXAM_GUEST_INVALID: "examLink.errors.guestInvalid",
  RATE_LIMITED: "examLink.errors.tooMany",
} as const;

export const GUEST_LIMITS = { NAME_MAX: 80, EMAIL_MAX: 254 } as const;

const FEATURE_DISABLED = "FEATURE_DISABLED";
/** Guests are switched off on this site: only signed-in people may use links. */
export const isGuestsOff = (error: unknown) => ApiError.is(error, FEATURE_DISABLED);
