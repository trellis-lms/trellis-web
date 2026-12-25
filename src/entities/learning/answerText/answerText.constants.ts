/** Base language tags the answer rules know; any other language gets the common rules only. */
export const ANSWER_LANGUAGES = {
  DE: "de",
  EN: "en",
  ES: "es",
  FR: "fr",
  IT: "it",
  JA: "ja",
  KO: "ko",
  PT: "pt",
  RU: "ru",
  VI: "vi",
  ZH: "zh",
} as const;

/** Compared character by character: Chinese and Japanese have no spaces, Korean spacing varies. */
export const CHARACTER_LANGUAGES: readonly string[] = [
  ANSWER_LANGUAGES.ZH,
  ANSWER_LANGUAGES.JA,
  ANSWER_LANGUAGES.KO,
];

/** The part of a language tag before the region, in lower case: "zh" of "zh-TW". */
export const baseLanguageOf = (language: string): string => (language.split("-")[0] ?? "").toLowerCase();

/**
 * How many kana one kanji may be read as. Without a dictionary the length is all that can be checked
 * when a learner writes a reading instead of the kanji.
 */
export const KANA_PER_KANJI = { MIN: 1, MAX: 4 } as const;

/** The longest run of kanji taken as one reading, so a pasted page cannot stall the comparison. */
export const MAX_KANJI_RUN = 12;
