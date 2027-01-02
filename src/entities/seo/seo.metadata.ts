import type { Metadata } from "next";
import { BING_VERIFICATION_NAME, SEO_ATTRIBUTES } from "./seo.constants";
import type { SeoMetaTag, SeoView } from "./seo.types";

export function seoShareImages(seo: SeoView | undefined) {
  return seo?.defaultShareImageUrl ? [{ url: seo.defaultShareImageUrl }] : undefined;
}

/** Next writes `other` as `name=` tags only; these are rendered by the layout. */
export function seoPropertyTags(seo: SeoView | undefined): SeoMetaTag[] {
  return seo?.extraMetaTags.filter((tag) => tag.attribute === SEO_ATTRIBUTES.PROPERTY) ?? [];
}

/** What is the same on every page; a page that sets one of these keys replaces it. */
export function siteSeoMetadata(seo: SeoView | undefined): Metadata {
  if (!seo) return {};
  const names = new Map<string, string[]>();
  for (const tag of seo.extraMetaTags) {
    if (tag.attribute !== SEO_ATTRIBUTES.NAME) continue;
    names.set(tag.key, [...(names.get(tag.key) ?? []), tag.content]);
  }
  const images = seoShareImages(seo);
  const bing = seo.bingSiteVerification;
  return {
    verification: {
      google: seo.googleSiteVerification || undefined,
      other: bing ? { [BING_VERIFICATION_NAME]: bing } : undefined,
    },
    other: Object.fromEntries(names),
    ...(seo.indexingAllowed ? {} : { robots: { index: false, follow: false } }),
    ...(images ? { openGraph: { images }, twitter: { card: "summary_large_image", images } } : {}),
  };
}
