import type { components } from "@/shared/api/generated/openapi";

export type SeoView = components["schemas"]["SeoView"];
export type SeoSettingsView = components["schemas"]["SeoSettingsView"];
export type SeoSettingsUpdate = components["schemas"]["UpdateSeoSettingsRequest"];
export type SeoMetaTag = components["schemas"]["SeoMetaTag"];
export type SeoAttribute = SeoMetaTag["attribute"];
