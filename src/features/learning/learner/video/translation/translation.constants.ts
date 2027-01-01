/**
 * Machine translation of a transcript with the browser's built-in Translator API (Chrome 138+
 * desktop): the language packs run on the device, so no text leaves the browser and nothing is paid.
 */

/** Prefix of a translation option that the browser writes, as opposed to a caption track. */
export const MACHINE_TRANSLATION_PREFIX = "mt:";

/** Targets offered in the translation selector; names come from `Intl.DisplayNames`, not i18n. */
export const MACHINE_TRANSLATION_TARGETS = [
  "vi",
  "en",
  "es",
  "zh",
  "ja",
  "ko",
  "fr",
  "de",
  "pt",
  "ru",
  "it",
  "id",
  "th",
] as const;

/** Sentences translated between two state updates, so the list fills in visibly without a render per line. */
export const TRANSLATION_BATCH_SIZE = 5;

/** Every value is an i18n key under `videoStudy.translation.status`. */
export const TRANSLATION_STATUSES = {
  IDLE: "idle",
  /** The browser has no Translator API (Firefox, Safari, older Chrome, mobile). */
  UNSUPPORTED: "unsupported",
  /** The browser cannot translate this language pair. */
  UNAVAILABLE: "unavailable",
  /** A language pack must be downloaded, and Chrome only starts that from a click. */
  NEEDS_DOWNLOAD: "needsDownload",
  DOWNLOADING: "downloading",
  TRANSLATING: "translating",
  /** The browser has a translator that does not answer. */
  NO_ANSWER: "noAnswer",
  READY: "ready",
  FAILED: "failed",
} as const;
/** The browser's translator gave up on a language pair, so the server takes over where allowed. */
export const DEVICE_FAILURES: readonly string[] = [
  TRANSLATION_STATUSES.UNAVAILABLE,
  TRANSLATION_STATUSES.FAILED,
  TRANSLATION_STATUSES.NO_ANSWER,
];
export type TranslationStatus = (typeof TRANSLATION_STATUSES)[keyof typeof TRANSLATION_STATUSES];

export function machineTranslationId(target: string): string {
  return `${MACHINE_TRANSLATION_PREFIX}${target}`;
}

/** The target language of a machine-translation option, or `undefined` for a caption track. */
export function machineTranslationTarget(optionId: string): string | undefined {
  return optionId.startsWith(MACHINE_TRANSLATION_PREFIX)
    ? optionId.slice(MACHINE_TRANSLATION_PREFIX.length)
    : undefined;
}

/**
 * Query of the study route: the language asked for, when the video has no captions in it. Kept here
 * rather than with the routes, which every page loads.
 */
export const MISSING_LANGUAGE_QUERY = "asked";
