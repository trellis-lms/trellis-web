import { del, get, put } from "@/shared/api/http";
import { HTTP_HEADERS } from "@/shared/constants/http";
import { CURSOR_QUERY } from "@/shared/constants/pagination";
import { CAPTION_API, CAPTION_HISTORY_PAGE_SIZE, CAPTION_PROVIDER_CODES } from "./captionSources.constants";
import {
  toCaptionHistoryPage,
  toCaptionSourceItem,
  toCaptionSourcesModel,
  toCaptionUsageSeries,
} from "./captionSources.mappers";
import type {
  CaptionPolicySave,
  CaptionProviderId,
  CaptionUsagePeriod,
  Schemas,
} from "./captionSources.types";

const keyParams = (provider: CaptionProviderId) => ({
  pathParams: { provider: CAPTION_PROVIDER_CODES[provider] },
});

export const captionSourcesApi = {
  sources: async (signal?: AbortSignal) =>
    toCaptionSourcesModel(await get<Schemas["CaptionSourcesView"]>(CAPTION_API.ROOT, { signal })),

  savePolicy: async ({ expectedVersion, settings, dailyRequestsPerUser }: CaptionPolicySave) =>
    toCaptionSourcesModel(
      await put<Schemas["CaptionSourcesView"]>(
        CAPTION_API.ROOT,
        {
          sources: settings.map(toCaptionSourceItem),
          dailyRequestsPerUser,
        } satisfies Schemas["SaveCaptionPolicyRequest"],
        { headers: { [HTTP_HEADERS.IF_MATCH]: `"${expectedVersion}"` } },
      ),
    ),

  saveKey: async (provider: CaptionProviderId, key: string) =>
    toCaptionSourcesModel(
      await put<Schemas["CaptionSourcesView"]>(
        CAPTION_API.KEY,
        { key } satisfies Schemas["SaveProviderKeyRequest"],
        keyParams(provider),
      ),
    ),

  removeKey: async (provider: CaptionProviderId) =>
    toCaptionSourcesModel(await del<Schemas["CaptionSourcesView"]>(CAPTION_API.KEY, keyParams(provider))),

  history: async (after: string | undefined, signal?: AbortSignal) =>
    toCaptionHistoryPage(
      await get<Schemas["CaptionChangePage"]>(CAPTION_API.CHANGES, {
        params: { [CURSOR_QUERY.FIRST]: CAPTION_HISTORY_PAGE_SIZE, [CURSOR_QUERY.AFTER]: after },
        signal,
      }),
    ),

  usage: async (days: CaptionUsagePeriod, signal?: AbortSignal) =>
    toCaptionUsageSeries(
      await get<Schemas["CaptionProviderUsageView"][]>(CAPTION_API.USAGE, { params: { days }, signal }),
    ),
};
