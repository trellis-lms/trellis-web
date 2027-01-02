import { INTRO_VIDEO_FILES } from "./introVideo.manifest";

/** The films of `public/onboarding/`, rebuilt by `scripts/onboarding/build.sh`. */
export const INTRO_VIDEO_PATH = "/onboarding";

export const INTRO_VIDEO_SIZE = { width: 1280, height: 720 } as const;

const files = ({ webm, mp4, jpg }: { webm: string; mp4: string; jpg: string }) => ({
  webm: `${INTRO_VIDEO_PATH}/${webm}`,
  mp4: `${INTRO_VIDEO_PATH}/${mp4}`,
  poster: `${INTRO_VIDEO_PATH}/${jpg}`,
});

export const INTRO_FILMS = { LEARNING: "learning", TEACHER: "teacher", REVIEW: "review" } as const;
export type IntroFilm = (typeof INTRO_FILMS)[keyof typeof INTRO_FILMS];

export const INTRO_VIDEOS = {
  learning: files(INTRO_VIDEO_FILES.learn),
  teacher: files(INTRO_VIDEO_FILES.teacher),
  review: files(INTRO_VIDEO_FILES.review),
} as const;

/** The names carry a content hash, so a kept copy never goes stale. */
export const INTRO_VIDEO_CACHE = "public, max-age=31536000, immutable";
