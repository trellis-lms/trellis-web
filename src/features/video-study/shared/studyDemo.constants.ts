/**
 * The video the home-page study preview shows. Blender Foundation open movie "Tears of Steel",
 * released under Creative Commons Attribution 3.0 (the video description says so and links the
 * licence; https://mango.blender.org repeats it), so it may be shown and cut here with credit. The lines
 * are quoted from the film's official English subtitle file (TOS-en.srt), five in a row, kept
 * short on purpose. They are fixture data in the language being studied; only the translation
 * under each line comes from i18n.
 */
export const SHOWCASE_VIDEO = {
  videoId: "R6MlUcmOul8",
  title: "Tears of Steel - Blender VFX Open Movie",
  channel: "Blender Foundation · mango.blender.org",
  license: "CC BY 3.0",
  durationSeconds: 734,
} as const;

/**
 * An 8-second, silent cut of the film around these lines (3:54 to 4:02), served from our own origin so
 * the page loads no player and no third-party script. Re-encode from the Blender download, never
 * from YouTube. One H.264 MP4: every current browser plays it, and here it came out smaller than VP9.
 */
export const SHOWCASE_CLIP = {
  mp4: "/videos/home/tears-of-steel-loop.mp4",
  poster: "/videos/home/tears-of-steel-loop.jpg",
} as const;

export type ShowcaseLine = { startSeconds: number; words: readonly string[] };

export const SHOWCASE_LINES: readonly ShowcaseLine[] = [
  { startSeconds: 235, words: ["You", "love", "her."] },
  { startSeconds: 237, words: ["She", "is", "your", "passion!"] },
  { startSeconds: 240, words: ["Be", "tender", "to", "her."] },
  { startSeconds: 241, words: ["Be", "honest!", "Eh-", "be", "tender."] },
  { startSeconds: 245, words: ["Remind", "her", "what", "love", "is."] },
];

/** Translation keys under `home.videoShowcase.mock`, one per line, in the same order. */
export const SHOWCASE_TRANSLATION_KEYS = ["line1", "line2", "line3", "line4", "line5"] as const;

/** Which line each scene is about. */
export const SHOWCASE_LINE_INDEX = { DICTATION: 1, WORDS: 2 } as const;

/** The word the learner clicks in the words scene, and its position in that line. */
export const SHOWCASE_WORD_INDEX = 1;

export const DICTATION_TOKEN_STATES = { CORRECT: "correct", WRONG: "wrong" } as const;
export type DictationState = (typeof DICTATION_TOKEN_STATES)[keyof typeof DICTATION_TOKEN_STATES];

/** What the learner "typed" for line 2: one word wrong ("you" for "your"), so accuracy is 3 of 4. */
export const SHOWCASE_DICTATION: readonly { word: string; state: DictationState }[] = [
  { word: "She", state: DICTATION_TOKEN_STATES.CORRECT },
  { word: "is", state: DICTATION_TOKEN_STATES.CORRECT },
  { word: "you", state: DICTATION_TOKEN_STATES.WRONG },
  { word: "passion", state: DICTATION_TOKEN_STATES.CORRECT },
];
export const SHOWCASE_ACCURACY_PERCENT = 75;
