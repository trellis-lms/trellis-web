import { TRANSLATION_CHANGE_KINDS, TRANSLATION_PROVIDER_CODES } from "./translationProviders.constants";
import type {
  Schemas,
  TranslationHistoryPage,
  TranslationProviderId,
  TranslationProvidersModel,
} from "./translationProviders.types";

/** Undefined for a provider the backend lists and this build does not know yet. */
export function toTranslationProviderId(code: string): TranslationProviderId | undefined {
  const ids = Object.keys(TRANSLATION_PROVIDER_CODES) as TranslationProviderId[];
  return ids.find((key) => TRANSLATION_PROVIDER_CODES[key] === code);
}

export function toTranslationProvidersModel(
  view: Schemas["TranslationProvidersView"],
): TranslationProvidersModel {
  const items = view.providers.map((item, position) => ({
    item,
    position,
    id: toTranslationProviderId(item.provider),
  }));
  const known = items.flatMap(({ item, id }) => (id ? [{ item, id }] : []));
  return {
    version: view.version,
    settings: known.map(({ item, id }) => ({
      id,
      enabled: item.enabled,
      model: item.model,
      // The server sends null, not nothing, for a provider billed by tokens.
      monthlyCharLimit: item.monthlyCharLimit ?? undefined,
    })),
    unknownSettings: items
      .filter(({ id }) => !id)
      .map(({ item, position }) => ({
        position,
        setting: {
          provider: item.provider,
          enabled: item.enabled,
          model: item.model,
          monthlyCharLimit: item.monthlyCharLimit ?? undefined,
        },
      })),
    providers: known.map(({ item, id }) => ({
      id,
      defaultModel: item.defaultModel,
      // Every provider the screen knows is an outside account.
      needsKey: true,
      saved:
        item.lastFour && item.savedAt
          ? { lastFour: item.lastFour, by: item.savedBy ?? null, at: item.savedAt }
          : null,
      isRejected: item.rejected,
      limit: item.limit && item.limitedAt ? { kind: item.limit, since: item.limitedAt } : null,
      inputTokensToday: item.inputTokensToday,
      outputTokensToday: item.outputTokensToday,
      characters:
        typeof item.monthlyCharLimit !== "number"
          ? null
          : {
              used: item.charactersThisMonth,
              reserved: item.charactersReserved,
              isCapReached: item.capReached,
            },
    })),
    limits: {
      dailyRequestsPerUser: view.dailyRequestsPerUser,
      dailyRequestsTotal: view.dailyRequestsTotal,
      maxTranscriptChars: view.maxTranscriptChars,
    },
    routing: view.routing,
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
      changes: item.changes.flatMap((change) => {
        const provider = change.provider ? toTranslationProviderId(change.provider) : null;
        // A change of a provider the screen cannot name is left out.
        return provider === undefined ? [] : [{ kind: TRANSLATION_CHANGE_KINDS[change.kind], provider }];
      }),
    })),
    nextCursor: page.hasNext ? page.nextCursor : undefined,
  };
}
