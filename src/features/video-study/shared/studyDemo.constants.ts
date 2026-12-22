/**
 * The video the home-page study preview shows: Blender Studio's animated short "Sprite Fright",
 * released under Creative Commons Attribution 4.0 (https://studio.blender.org/films/sprite-fright/),
 * so it may be shown and cut here with credit; the logos and trademarks are not covered. The lines
 * are quoted from the film's official English subtitle track, five in a row, kept short on purpose.
 * They are fixture data in the language being studied; only the translation under each line comes
 * from i18n. The sample data uses the same film (`videoStudy.fixtures.ts`).
 */
export const SHOWCASE_VIDEO = {
  videoId: "_cMxraX_5RE",
  title: "Sprite Fright - Blender Open Movie",
  channel: "Blender Studio · studio.blender.org",
  license: "CC BY 4.0",
  durationSeconds: 630,
} as const;

/**
 * An 8-second, silent cut of the film around these lines (3:26 to 3:34), at the film's own
 * 1146x480, served from our own origin so the page loads no player and no third-party script.
 * Re-encode from the released file, never from YouTube. One H.264 MP4: every current browser plays it.
 */
export const SHOWCASE_CLIP = {
  mp4: "/videos/home/sprite-fright-loop.mp4",
  poster: "/videos/home/sprite-fright-loop.jpg",
} as const;

export type ShowcaseLine = { startSeconds: number; words: readonly string[] };

export const SHOWCASE_LINES: readonly ShowcaseLine[] = [
  { startSeconds: 199, words: ["I'll", "be", "right", "down."] },
  { startSeconds: 206, words: ["Could", "I", "interest", "you", "in", "some", "peppermint", "tea?"] },
  { startSeconds: 208, words: ["What", "are", "you", "guys?"] },
  { startSeconds: 210, words: ["We", "are", "Sprites."] },
  {
    startSeconds: 214,
    words: ["We", "take", "care", "of", "the", "animals,", "plants,", "birds,", "moss..."],
  },
];

/** Translation keys under `home.videoShowcase.mock`, one per line, in the same order. */
export const SHOWCASE_TRANSLATION_KEYS = ["line1", "line2", "line3", "line4", "line5"] as const;

/** Which line each scene is about. */
export const SHOWCASE_LINE_INDEX = { DICTATION: 2, WORDS: 1 } as const;

/** The word the learner clicks in the words scene, and its position in that line. */
export const SHOWCASE_WORD_INDEX = 6;

export const DICTATION_TOKEN_STATES = { CORRECT: "correct", WRONG: "wrong" } as const;
export type DictationState = (typeof DICTATION_TOKEN_STATES)[keyof typeof DICTATION_TOKEN_STATES];

/** What the learner "typed" for line 3: one word wrong ("your" for "you"), so accuracy is 3 of 4. */
export const SHOWCASE_DICTATION: readonly { word: string; state: DictationState }[] = [
  { word: "What", state: DICTATION_TOKEN_STATES.CORRECT },
  { word: "are", state: DICTATION_TOKEN_STATES.CORRECT },
  { word: "your", state: DICTATION_TOKEN_STATES.WRONG },
  { word: "guys", state: DICTATION_TOKEN_STATES.CORRECT },
];
export const SHOWCASE_ACCURACY_PERCENT = 75;
