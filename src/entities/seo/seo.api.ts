import { get, put, type RequestOptions } from "@/shared/api/http";
import { SEO_PATH, SEO_SETTINGS_PATH } from "./seo.constants";
import type { SeoSettingsUpdate, SeoSettingsView, SeoView } from "./seo.types";

export const seoApi = {
  get: (signal?: AbortSignal, cache?: Pick<RequestOptions, "next">) =>
    get<SeoView>(SEO_PATH, { signal, anonymous: true, ...cache }),
  settings: (signal?: AbortSignal) => get<SeoSettingsView>(SEO_SETTINGS_PATH, { signal }),
  update: (body: SeoSettingsUpdate) => put<SeoSettingsView>(SEO_SETTINGS_PATH, body),
};
