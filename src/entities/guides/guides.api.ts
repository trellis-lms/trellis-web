import { get, post, put } from "@/shared/api/http";
import { GUIDE_PATHS } from "./guides.constants";
import type { ApiGuideRole, GuidePreference, GuidePreferences, HiddenGuide } from "./guides.types";

export const guidesApi = {
  list: (signal?: AbortSignal) => get<GuidePreferences>(GUIDE_PATHS.LIST, { signal }),
  set: (role: ApiGuideRole, key: string, enabled: boolean) =>
    put<GuidePreference>(GUIDE_PATHS.ITEM, { enabled }, { pathParams: { role, key } }),
  importHidden: (items: readonly HiddenGuide[]) => post<GuidePreferences>(GUIDE_PATHS.IMPORT, { items }),
};
