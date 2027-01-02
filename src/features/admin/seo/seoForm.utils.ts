import type { SeoSettingsUpdate, SeoSettingsView, SeoMetaTag } from "@/entities/seo/seo.types";

/** A row keeps its own id so removing one does not move what was typed into another. */
export type TagRow = SeoMetaTag & { id: number };
export type SeoDraft = Omit<SeoSettingsUpdate, "expectedVersion" | "extraMetaTags"> & {
  extraMetaTags: TagRow[];
};

export function toDraft(view: SeoSettingsView): SeoDraft {
  return {
    googleSiteVerification: view.googleSiteVerification,
    bingSiteVerification: view.bingSiteVerification,
    extraMetaTags: view.extraMetaTags.map((tag, id) => ({ ...tag, id })),
    indexingAllowed: view.indexingAllowed,
    locales: view.locales,
    defaultShareImageUrl: view.defaultShareImageUrl,
  };
}

export function toUpdate(draft: SeoDraft, expectedVersion: number): SeoSettingsUpdate {
  return {
    ...draft,
    extraMetaTags: draft.extraMetaTags.map(({ attribute, key, content }) => ({ attribute, key, content })),
    expectedVersion,
  };
}
