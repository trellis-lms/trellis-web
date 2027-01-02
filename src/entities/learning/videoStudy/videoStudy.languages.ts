/** Base language tags with rules of their own; any other language gets the common rules only. */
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

/** The part of a language tag before the region, in lower case: "zh" of "zh-TW". */
export const baseLanguageOf = (language: string): string => (language.split("-")[0] ?? "").toLowerCase();
