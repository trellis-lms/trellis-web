import type { Schemas } from "./translationProviders.types";

/** The backend's names, keyed by the ids the screen and its messages use. */
export const TRANSLATION_PROVIDER_CODES = {
  gemini: "GEMINI",
  anthropic: "ANTHROPIC",
  openai: "OPENAI",
} as const satisfies Record<string, Schemas["TranslationProviderItem"]["provider"]>;

/** Product names: data, the same in every language. */
export const TRANSLATION_PROVIDER_NAMES = {
  gemini: "Google Gemini",
  anthropic: "Anthropic Claude",
  openai: "OpenAI",
} as const;

/** Where each provider hands out its keys. */
export const TRANSLATION_PROVIDER_KEY_PAGES = {
  gemini: "https://aistudio.google.com/apikey",
  anthropic: "https://platform.claude.com/settings/keys",
  openai: "https://platform.openai.com/api-keys",
} as const;

export const GEMINI_TERMS_URL = "https://aistudio.google.com/docs/terms";

export const TRANSLATION_API = {
  ROOT: "/api/translation-providers",
  CHANGES: "/api/translation-providers/changes",
  KEY: "/api/translation-providers/:provider/key",
  TEST: "/api/translation-providers/:provider/test",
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
} as const;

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
  INVALID: "invalid",
  FAILURE: "failure",
} as const;

export const TRANSLATION_CHANGE_KINDS = {
  ENABLED: "enabled",
  DISABLED: "disabled",
  MOVED: "moved",
  MODEL: "model",
  LIMITS: "limits",
  KEY_SAVED: "keySaved",
  KEY_REMOVED: "keyRemoved",
} as const;

export const TRANSLATION_TEST_OUTCOMES = {
  OK: "OK",
  KEY_REFUSED: "KEY_REFUSED",
  QUOTA_EXHAUSTED: "QUOTA_EXHAUSTED",
  MODEL_UNKNOWN: "MODEL_UNKNOWN",
  UNREACHABLE: "UNREACHABLE",
  FAILED: "FAILED",
} as const satisfies Record<string, Schemas["TranslationProviderTestView"]["outcome"]>;

export const TRANSLATION_LIMIT_MAXIMA = {
  DAILY_PER_USER: 10_000,
  DAILY_TOTAL: 100_000,
  TRANSCRIPT_CHARS: 1_000_000,
} as const;
