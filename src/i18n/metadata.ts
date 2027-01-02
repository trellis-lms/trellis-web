import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { seoShareImages } from "@/entities/seo/seo.metadata";
import { readSeoOnServer } from "@/entities/seo/seo.server";
import { publicOrigin } from "@/shared/api/backend";
import {
  DEFAULT_HREFLANG,
  OPEN_GRAPH_LOCALES,
  PREVIEW_IMAGE,
} from "@/shared/constants/linkPreview.constants";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import type { MessageKey } from "./i18n.types";
import { INTL_LOCALES, LOCALES, type Locale } from "./routing";

type RouteParams = { locale: Locale } & Record<string, string>;
type MetadataProps = { params: Promise<RouteParams> };

type PageMetadata = Omit<Metadata, "title"> & {
  /**
   * The page's address without its locale. Given by every page a stranger can open: it adds what a
   * chat or a search engine shows for the link. Pages behind sign-in leave it out, since a shared one
   * answers with the sign-in page.
   */
  publicPath?: string | ((params: RouteParams) => string);
  /** What a public page says about itself; without one it takes the site's description. */
  descriptionKey?: MessageKey;
};

/** For pages that stay reachable by URL but are not part of the public offer. */
export const NO_INDEX_METADATA: Metadata = { robots: { index: false, follow: false } };

export function localizedPath(locale: Locale, path: string): string {
  return path === SITE_ROUTES.home ? `/${locale}` : `/${locale}${path}`;
}

/** The same page in every language, for hreflang and the sitemap. */
export function languagePaths(path: string): Record<string, string> {
  return {
    ...Object.fromEntries(LOCALES.map((locale) => [INTL_LOCALES[locale], localizedPath(locale, path)])),
    [DEFAULT_HREFLANG]: path,
  };
}

/** Creates page metadata while preserving the locale layout's title template. */
export function createLocalizedMetadata(
  title: MessageKey,
  { publicPath, descriptionKey, ...metadata }: PageMetadata = {},
) {
  return async function generateMetadata({ params }: MetadataProps): Promise<Metadata> {
    const values = await params;
    const { locale } = values;
    const t = await getTranslations({ locale });
    if (publicPath === undefined) return { ...metadata, title: t(title) };

    const path = typeof publicPath === "function" ? publicPath(values) : publicPath;
    const seo = await readSeoOnServer();
    // The admin's own words are for the home page only; blank keeps the built-in text.
    const override = path === SITE_ROUTES.home ? seo?.locales[locale] : undefined;
    const shared = {
      title: override?.title || t(title),
      description: override?.description || t(descriptionKey ?? "common.metadata.description"),
    };
    // Without a configured address Next would write http://localhost into pages built ahead, so a
    // build that has none states no address and no picture.
    const addressed = publicOrigin() !== undefined;
    const url = addressed ? localizedPath(locale, path) : undefined;
    const images = addressed
      ? [
          {
            url: PREVIEW_IMAGE.path(locale),
            width: PREVIEW_IMAGE.width,
            height: PREVIEW_IMAGE.height,
            type: PREVIEW_IMAGE.type,
            alt: t("common.metadata.imageAlt"),
          },
        ]
      : seoShareImages(seo);
    return {
      ...metadata,
      ...shared,
      // A canonical on a page kept out of search would contradict its noindex.
      alternates:
        url !== undefined && metadata.robots === undefined && seo?.indexingAllowed !== false
          ? { canonical: url, languages: languagePaths(path) }
          : undefined,
      openGraph: {
        ...shared,
        type: "website",
        siteName: t("common.metadata.siteName"),
        url,
        locale: OPEN_GRAPH_LOCALES[locale],
        alternateLocale: LOCALES.filter((other) => other !== locale).map(
          (other) => OPEN_GRAPH_LOCALES[other],
        ),
        images,
      },
      twitter: { card: images ? "summary_large_image" : "summary", ...shared, images },
    };
  };
}
