import type { components } from "@/shared/api/generated/openapi";
import type {
  TRANSLATION_CHANGE_KINDS,
  TRANSLATION_ERRORS,
  TRANSLATION_KEY_ERRORS,
  TRANSLATION_PROVIDER_CODES,
  TRANSLATION_PROVIDER_STATES,
  TRANSLATION_TEST_ERRORS,
} from "./translationProviders.constants";

export type Schemas = components["schemas"];

export type TranslationProviderId = keyof typeof TRANSLATION_PROVIDER_CODES;
export type TranslationProviderState =
  (typeof TRANSLATION_PROVIDER_STATES)[keyof typeof TRANSLATION_PROVIDER_STATES];
export type TranslationError = (typeof TRANSLATION_ERRORS)[keyof typeof TRANSLATION_ERRORS];
export type TranslationKeyError = (typeof TRANSLATION_KEY_ERRORS)[keyof typeof TRANSLATION_KEY_ERRORS];
export type TranslationTestError = (typeof TRANSLATION_TEST_ERRORS)[keyof typeof TRANSLATION_TEST_ERRORS];
export type TranslationTestOutcome = Schemas["TranslationProviderTestView"]["outcome"];

/** What an administrator edits for a provider. The position in the list is the order of use. */
export type TranslationProviderSetting = {
  id: TranslationProviderId;
  enabled: boolean;
  model: string;
};

export type TranslationLimits = {
  dailyRequestsPerUser: number;
  dailyRequestsTotal: number;
  maxTranscriptChars: number;
};

/** What the server holds about a provider. The key itself is write-only and never comes back. */
export type TranslationProviderStatus = {
  id: TranslationProviderId;
  defaultModel: string;
  /** False for a provider the platform runs itself: it has no key to enter, remove or refuse. */
  needsKey: boolean;
  saved: { lastFour: string; by: string | null; at: string } | null;
  isRejected: boolean;
  inputTokensToday: number;
  outputTokensToday: number;
};

/** A provider this build does not know: not shown, and saved back as it was, where it was. */
export type UnknownTranslationSetting = {
  position: number;
  setting: Schemas["SaveTranslationProvidersRequest"]["providers"][number];
};

export type TranslationProvidersModel = {
  version: number;
  settings: TranslationProviderSetting[];
  unknownSettings: UnknownTranslationSetting[];
  providers: TranslationProviderStatus[];
  limits: TranslationLimits;
  requestsToday: number;
  isAvailable: boolean;
};

export type TranslationPolicySave = {
  expectedVersion: number;
  settings: TranslationProviderSetting[];
  unknownSettings: UnknownTranslationSetting[];
  limits: TranslationLimits;
};
/** `key: null` removes the saved key. */
export type TranslationKeySave = { provider: TranslationProviderId; key: string | null };
export type TranslationProviderTest = { provider: TranslationProviderId; model: string };

export type TranslationChange = {
  kind: (typeof TRANSLATION_CHANGE_KINDS)[keyof typeof TRANSLATION_CHANGE_KINDS];
  /** Null for a change that names no provider, such as the limits. */
  provider: TranslationProviderId | null;
};
export type TranslationHistoryEntry = {
  id: string;
  at: string;
  /** Null when the account is gone. */
  author: string | null;
  changes: TranslationChange[];
};
export type TranslationHistoryPage = { entries: TranslationHistoryEntry[]; nextCursor: string | undefined };
