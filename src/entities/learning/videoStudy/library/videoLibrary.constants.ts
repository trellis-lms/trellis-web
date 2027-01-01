import type { ErrorMessageMap } from "@/shared/api/errors";

/** How the saved video library behaves; the limits mirror the backend's validators. */

/** Recent videos fetched per page (keyset: "load more" appends the next). */
export const LIBRARY_PAGE_SIZE = 12;

/** The most the backend returns at once: how far back "already opened" is looked up for suggestions. */
export const LIBRARY_MEMBERSHIP_SIZE = 100;

/** The player saves where the learner is this often while a video plays (the backend allows 60/min). */
export const POSITION_SAVE_INTERVAL_MS = 15_000;

/** Below this the video is simply started again: resuming a few seconds in is noise. */
export const RESUME_MIN_MS = 5_000;

/** Within this much of the end the video was finished, so it starts over instead of resuming. */
export const RESUME_END_MARGIN_MS = 10_000;

/** Notes fetched per page (keyset: "show more" appends the next). */
export const NOTES_PAGE_SIZE = 50;

export const NOTE_MAX_LENGTH = 2_000;

/** Wire values of the backend's `VideoErrorCode`s the library screens branch on. */
export const VIDEO_LIBRARY_ERRORS = {
  ENTRY_NOT_FOUND: "VIDEO_LIBRARY_ENTRY_NOT_FOUND",
  NOTE_NOT_FOUND: "VIDEO_NOTE_NOT_FOUND",
  NOTE_VERSION_MISMATCH: "VIDEO_NOTE_VERSION_MISMATCH",
} as const;

export const VIDEO_LIBRARY_ERROR_MESSAGES: ErrorMessageMap = {
  [VIDEO_LIBRARY_ERRORS.NOTE_NOT_FOUND]: "videoStudy.notes.errors.gone",
  [VIDEO_LIBRARY_ERRORS.NOTE_VERSION_MISMATCH]: "videoStudy.notes.errors.changed",
};
