import type { Locale } from "@/i18n/routing";
import { SITE_ROUTES } from "./routes/site.routes";

/** The pages search engines may list, without their locale. Everything else is noindex. */
export const INDEXED_PATHS = [
  SITE_ROUTES.home,
  SITE_ROUTES.about,
  SITE_ROUTES.privacy,
  SITE_ROUTES.terms,
] as const;

/** hreflang of the address without a locale, which picks a language for the visitor. */
export const DEFAULT_HREFLANG = "x-default";

export const OPEN_GRAPH_LOCALES: Record<Locale, string> = { vi: "vi_VN", en: "en_GB", zh: "zh_CN" };

/**
 * The picture a shared link shows, made by `scripts/og/build-link-preview.mjs`. JPEG because Messenger
 * and Zalo do not take SVG and are unreliable with WebP.
 */
export const PREVIEW_IMAGE = {
  path: (locale: Locale) => `/images/og/link-${locale}.jpg`,
  width: 1200,
  height: 630,
  type: "image/jpeg",
} as const;

export const SITE_ICONS = {
  manifest: "/images/icons/site.webmanifest",
  small: { url: "/images/icons/icon-32.png", sizes: "32x32", type: "image/png" },
  apple: { url: "/images/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
} as const;
