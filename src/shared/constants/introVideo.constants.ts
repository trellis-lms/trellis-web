/** The films of `public/onboarding/`, rebuilt by `scripts/onboarding/build.sh`. */
export const INTRO_VIDEO_PATH = "/onboarding";

export const INTRO_VIDEO_SIZE = { width: 1280, height: 720 } as const;

const files = (name: string) => ({
  webm: `${INTRO_VIDEO_PATH}/${name}.webm`,
  mp4: `${INTRO_VIDEO_PATH}/${name}.mp4`,
  poster: `${INTRO_VIDEO_PATH}/${name}.jpg`,
});

export const INTRO_FILMS = { LEARNING: "learning", TEACHER: "teacher" } as const;
export type IntroFilm = (typeof INTRO_FILMS)[keyof typeof INTRO_FILMS];

export const INTRO_VIDEOS = { learning: files("learn"), teacher: files("teacher") } as const;

/** The names carry no content hash, so a rebuilt film must reach people within a day. */
export const INTRO_VIDEO_CACHE = "public, max-age=86400, stale-while-revalidate=604800";
