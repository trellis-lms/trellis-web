import type { Schemas } from "./translationProviders.types";

/** The backend's names, keyed by the ids the screen and its messages use. */
export const TRANSLATION_PROVIDER_CODES = {
  gemini: "GEMINI",
  anthropic: "ANTHROPIC",
  openai: "OPENAI",
  googleTranslate: "GOOGLE_TRANSLATE",
} as const satisfies Record<string, Schemas["TranslationProviderItem"]["provider"]>;

/** Product names: data, the same in every language. */
export const TRANSLATION_PROVIDER_NAMES = {
  gemini: "Google Gemini",
  anthropic: "Anthropic Claude",
  openai: "OpenAI",
  googleTranslate: "Google Cloud Translation",
} as const;

/** Where each provider hands out its keys. */
export const TRANSLATION_PROVIDER_KEY_PAGES = {
  gemini: "https://aistudio.google.com/apikey",
  anthropic: "https://platform.claude.com/settings/keys",
  openai: "https://platform.openai.com/api-keys",
  googleTranslate: "https://console.cloud.google.com/apis/credentials",
} as const;

export const GEMINI_TERMS_URL = "https://aistudio.google.com/docs/terms";

export const TRANSLATION_API = {
  ROOT: "/api/translation-providers",
  CHANGES: "/api/translation-providers/changes",
  KEY: "/api/translation-providers/:provider/key",
  TEST: "/api/translation-providers/:provider/test",
  PREVIEW: "/api/translation-providers/:provider/preview",
} as const;

export const TRANSLATION_PROVIDER_CONFLICT_CODE = "TRANSLATION_PROVIDER_CONFLICT";
export const TRANSLATION_PROVIDER_KEY_MISSING_CODE = "TRANSLATION_PROVIDER_KEY_MISSING";
export const TRANSLATION_HISTORY_PAGE_SIZE = 10;
/** Today's figures move while the page is open. */
export const TRANSLATION_REFRESH_MS = 60_000;

/** Every value doubles as an i18n key segment under `adminTranslation.*`. */
export const TRANSLATION_PROVIDER_STATES = {
  ACTIVE: "active",
  OFF: "off",
  NO_KEY: "noKey",
  REJECTED: "rejected",
  RATE_LIMITED: "rateLimited",
  NO_CREDIT: "noCredit",
  OVERLOADED: "overloaded",
  CAP_REACHED: "capReached",
} as const;

/** What the card says for each reason the backend keeps from the last real job. */
export const TRANSLATION_LIMIT_STATES = {
  RATE_LIMIT: TRANSLATION_PROVIDER_STATES.RATE_LIMITED,
  NO_CREDIT: TRANSLATION_PROVIDER_STATES.NO_CREDIT,
  OVERLOADED: TRANSLATION_PROVIDER_STATES.OVERLOADED,
} as const satisfies Record<NonNullable<Schemas["TranslationProviderView"]["limit"]>, string>;

export const TRANSLATION_ERRORS = {
  FORBIDDEN: "forbidden",
  CONFLICT: "conflict",
  INVALID: "invalid",
  FAILURE: "failure",
} as const;

export const TRANSLATION_KEY_ERRORS = {
  FORBIDDEN: "forbidden",
  INVALID: "invalid",
  FAILURE: "failure",
} as const;

export const TRANSLATION_TEST_ERRORS = {
  NO_KEY: "noKey",
  TOO_MANY: "tooMany",
  MODEL: "model",
  TOO_LONG: "tooLong",
  INVALID: "invalid",
  FAILURE: "failure",
} as const;

/** The field a refused test or trial names, and what that means for the person. */
export const TRANSLATION_TEST_FIELD_ERRORS: Partial<Record<string, "model" | "tooLong">> = {
  model: TRANSLATION_TEST_ERRORS.MODEL,
  text: TRANSLATION_TEST_ERRORS.TOO_LONG,
};

export const TRANSLATION_CHANGE_KINDS = {
  ENABLED: "enabled",
  DISABLED: "disabled",
  MOVED: "moved",
  MODEL: "model",
  LIMITS: "limits",
  KEY_SAVED: "keySaved",
  KEY_REMOVED: "keyRemoved",
  CHARACTER_LIMIT: "characterLimit",
  ROUTING: "routing",
} as const;

export const TRANSLATION_TEST_OUTCOMES = {
  OK: "OK",
  KEY_REFUSED: "KEY_REFUSED",
  QUOTA_EXHAUSTED: "QUOTA_EXHAUSTED",
  MODEL_UNKNOWN: "MODEL_UNKNOWN",
  UNREACHABLE: "UNREACHABLE",
  FAILED: "FAILED",
  CAP_REACHED: "CAP_REACHED",
} as const satisfies Record<string, Schemas["TranslationProviderTestView"]["outcome"]>;

export const TRANSLATION_LIMIT_MAXIMA = {
  DAILY_PER_USER: 10_000,
  DAILY_TOTAL: 100_000,
  TRANSCRIPT_CHARS: 1_000_000,
  MONTHLY_CHARS: 100_000_000,
} as const;

/** What one trial takes, and the languages it offers. */
export const TRANSLATION_PREVIEW = {
  MAX_CHARACTERS: 2_000,
  MAX_LINES: 20,
  LANGUAGES: ["en", "vi", "zh"],
  SOURCE: "en",
  TARGET: "vi",
} as const;
