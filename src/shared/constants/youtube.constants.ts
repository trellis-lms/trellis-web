/**
 * The YouTube hosts the video-study routes talk to. Shared by `next.config.ts` (the route-scoped
 * security headers) and the player hook (the embed URL), so the policy and the iframe cannot drift.
 * Embeds use the privacy-enhanced host; `www.youtube.com` is only the script host for the IFrame API.
 */
export const YOUTUBE_HOSTS = {
  /** Serves `iframe_api` and `www-widgetapi.js`. */
  script: "https://www.youtube.com",
  /** Where the player iframe is loaded from (no tracking cookies until the viewer plays). */
  frame: "https://www.youtube-nocookie.com",
  /** Video thumbnails. */
  image: "https://i.ytimg.com",
} as const;

export const YOUTUBE_IFRAME_API_URL = `${YOUTUBE_HOSTS.script}/iframe_api`;
export const YOUTUBE_EMBED_PATH = "/embed/";
export const YOUTUBE_WATCH_URL = `${YOUTUBE_HOSTS.script}/watch?v=`;
export const YOUTUBE_VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
/**
 * Thumbnail files, sharpest first. `maxresdefault` (1280x720) exists only for HD uploads; for the
 * others YouTube answers with a 120x90 grey placeholder instead of an error, so the tile checks the
 * width it got and falls back to `hqdefault` (480x360, always there).
 */
export const YOUTUBE_THUMBNAIL_FILES = { SHARP: "maxresdefault.jpg", FALLBACK: "hqdefault.jpg" } as const;
export type YoutubeThumbnailFile = (typeof YOUTUBE_THUMBNAIL_FILES)[keyof typeof YOUTUBE_THUMBNAIL_FILES];
/** Width of the placeholder YouTube serves for a missing thumbnail size. */
export const YOUTUBE_PLACEHOLDER_WIDTH = 120;
export const YOUTUBE_THUMBNAIL_PATH = "/vi/";

/** Path prefix (after the locale) of the routes that need the relaxed headers. */
export const VIDEO_STUDY_PATH_SEGMENT = "video";
/**
 * Path (after the locale) of the video lessons a teacher assigns, which play the same player. A
 * browser keeps the first document's policy across client-side navigation, so links into these
 * pages load a new document.
 */
export const VIDEO_LESSON_PATH = "learn/assignments/video";
/** The review session plays the moment of the video a sentence card came from; the same rule applies. */
export const REVIEW_SESSION_PATH = "learn/review/session";
/** Practising mistakes replays the moment of the video a missed sentence came from; the same rule applies. */
export const MISTAKE_PRACTICE_PATH = "learn/mistakes/practice";
/** The page where a teacher checks a lesson against its video; the same rule applies. */
export const VIDEO_LESSON_EDITOR_PATH = "studio/video-lessons/:lessonId/edit";

/**
 * The player reports its host page through `Referer`; with `no-referrer` it can answer with a
 * configuration error (152/153), so these routes send the origin only.
 */
export const VIDEO_STUDY_REFERRER_POLICY = "strict-origin-when-cross-origin";
/**
 * Microphone (the shadowing recorder) and tab sharing (listening mode) for this origin only; the
 * YouTube iframe is never granted either.
 */
export const VIDEO_STUDY_PERMISSIONS_POLICY =
  "camera=(), microphone=(self), display-capture=(self), geolocation=()";
