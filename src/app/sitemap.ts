import type { MetadataRoute } from "next";
import { readSeoOnServer } from "@/entities/seo/seo.server";
import { languagePaths, localizedPath } from "@/i18n/metadata";
import { LOCALES } from "@/i18n/routing";
import { publicOrigin } from "@/shared/api/backend";
import { INDEXED_PATHS } from "@/shared/constants/linkPreview.constants";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const seo = await readSeoOnServer();
  if (seo?.indexingAllowed === false) return [];
  // A sitemap may only hold absolute addresses; without a configured one there is nothing to list.
  const origin = publicOrigin();
  if (!origin) return [];
  const absolute = (path: string) => `${origin}${path === SITE_ROUTES.home ? "" : path}`;
  return INDEXED_PATHS.flatMap((path) => {
    const languages = Object.fromEntries(
      Object.entries(languagePaths(path)).map(([language, other]) => [language, absolute(other)]),
    );
    return LOCALES.map((locale) => ({
      url: absolute(localizedPath(locale, path)),
      alternates: { languages },
    }));
  });
}
