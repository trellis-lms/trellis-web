import { TRANSLATION_CHANGE_KINDS, TRANSLATION_PROVIDER_CODES } from "./translationProviders.constants";
import type {
  Schemas,
  TranslationHistoryPage,
  TranslationProviderId,
  TranslationProvidersModel,
} from "./translationProviders.types";

export function toTranslationProviderId(code: string): TranslationProviderId {
  const ids = Object.keys(TRANSLATION_PROVIDER_CODES) as TranslationProviderId[];
  const id = ids.find((key) => TRANSLATION_PROVIDER_CODES[key] === code);
  if (!id) throw new Error(`Unknown translation provider ${code}`);
  return id;
}

export function toTranslationProvidersModel(
  view: Schemas["TranslationProvidersView"],
): TranslationProvidersModel {
  return {
    version: view.version,
    settings: view.providers.map((item) => ({
      id: toTranslationProviderId(item.provider),
      enabled: item.enabled,
      model: item.model,
    })),
    providers: view.providers.map((item) => ({
      id: toTranslationProviderId(item.provider),
      defaultModel: item.defaultModel,
      // Every provider the contract lists today is an outside account.
      needsKey: true,
      saved:
        item.lastFour && item.savedAt
          ? { lastFour: item.lastFour, by: item.savedBy ?? null, at: item.savedAt }
          : null,
      isRejected: item.rejected,
      inputTokensToday: item.inputTokensToday,
      outputTokensToday: item.outputTokensToday,
    })),
    limits: {
      dailyRequestsPerUser: view.dailyRequestsPerUser,
      dailyRequestsTotal: view.dailyRequestsTotal,
      maxTranscriptChars: view.maxTranscriptChars,
    },
    requestsToday: view.requestsToday,
    isAvailable: view.available,
  };
}

export function toTranslationHistoryPage(
  page: Schemas["TranslationProviderChangePage"],
): TranslationHistoryPage {
  return {
    entries: page.items.map((item) => ({
      id: item.id,
      at: item.at,
      author: item.author ?? null,
      changes: item.changes.map((change) => ({
        kind: TRANSLATION_CHANGE_KINDS[change.kind],
        provider: change.provider ? toTranslationProviderId(change.provider) : null,
      })),
    })),
    nextCursor: page.hasNext ? page.nextCursor : undefined,
  };
}
