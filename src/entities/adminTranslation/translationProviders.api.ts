import { del, get, post, put } from "@/shared/api/http";
import { HTTP_HEADERS } from "@/shared/constants/http";
import { CURSOR_QUERY } from "@/shared/constants/pagination";
import {
  TRANSLATION_API,
  TRANSLATION_HISTORY_PAGE_SIZE,
  TRANSLATION_PROVIDER_CODES,
} from "./translationProviders.constants";
import { toTranslationHistoryPage, toTranslationProvidersModel } from "./translationProviders.mappers";
import type {
  Schemas,
  TranslationPolicySave,
  TranslationPreview,
  TranslationProviderId,
  TranslationProviderTest,
} from "./translationProviders.types";

const providerParams = (provider: TranslationProviderId) => ({
  pathParams: { provider: TRANSLATION_PROVIDER_CODES[provider] },
});

function toProviderRequests(
  settings: TranslationPolicySave["settings"],
  unknownSettings: TranslationPolicySave["unknownSettings"],
): Schemas["SaveTranslationProvidersRequest"]["providers"] {
  const requests: Schemas["SaveTranslationProvidersRequest"]["providers"] = settings.map((setting) => ({
    provider: TRANSLATION_PROVIDER_CODES[setting.id],
    enabled: setting.enabled,
    model: setting.model.trim(),
    monthlyCharLimit: setting.monthlyCharLimit,
  }));
  for (const { position, setting } of unknownSettings) requests.splice(position, 0, setting);
  return requests;
}

export const translationProvidersApi = {
  providers: async (signal?: AbortSignal) =>
    toTranslationProvidersModel(
      await get<Schemas["TranslationProvidersView"]>(TRANSLATION_API.ROOT, { signal }),
    ),

  savePolicy: async ({
    expectedVersion,
    settings,
    unknownSettings,
    limits,
    routing,
  }: TranslationPolicySave) =>
    toTranslationProvidersModel(
      await put<Schemas["TranslationProvidersView"]>(
        TRANSLATION_API.ROOT,
        {
          providers: toProviderRequests(settings, unknownSettings),
          ...limits,
          routing,
        } satisfies Schemas["SaveTranslationProvidersRequest"],
        { headers: { [HTTP_HEADERS.IF_MATCH]: `"${expectedVersion}"` } },
      ),
    ),

  saveKey: async (provider: TranslationProviderId, key: string) =>
    toTranslationProvidersModel(
      await put<Schemas["TranslationProvidersView"]>(
        TRANSLATION_API.KEY,
        { key } satisfies Schemas["SaveProviderKeyRequest"],
        providerParams(provider),
      ),
    ),

  removeKey: async (provider: TranslationProviderId) =>
    toTranslationProvidersModel(
      await del<Schemas["TranslationProvidersView"]>(TRANSLATION_API.KEY, providerParams(provider)),
    ),

  test: ({ provider, model }: TranslationProviderTest) =>
    post<Schemas["TranslationProviderTestView"]>(
      TRANSLATION_API.TEST,
      { model: model.trim() || undefined } satisfies Schemas["TestTranslationProviderRequest"],
      providerParams(provider),
    ),

  preview: ({ provider, model, ...text }: TranslationPreview) =>
    post<Schemas["TranslationPreviewView"]>(
      TRANSLATION_API.PREVIEW,
      { ...text, model: model.trim() || undefined } satisfies Schemas["PreviewTranslationRequest"],
      providerParams(provider),
    ),

  history: async (after: string | undefined, signal?: AbortSignal) =>
    toTranslationHistoryPage(
      await get<Schemas["TranslationProviderChangePage"]>(TRANSLATION_API.CHANGES, {
        params: { [CURSOR_QUERY.FIRST]: TRANSLATION_HISTORY_PAGE_SIZE, [CURSOR_QUERY.AFTER]: after },
        signal,
      }),
    ),
};
