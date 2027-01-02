import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { createLocalizedMetadata } from "@/i18n/metadata";
import { setRequestLocale } from "next-intl/server";
import { siteContact } from "@/features/marketing/shared/site.contact";
import { AboutPage } from "@/features/marketing/pages/AboutPage";
import type { Locale } from "@/i18n/routing";

type PageProps = { params: Promise<{ locale: Locale }> };

export const generateMetadata = createLocalizedMetadata("marketing.about.meta.title", {
  publicPath: SITE_ROUTES.about,
  descriptionKey: "marketing.about.meta.description",
});

// The contact is a runtime setting: a page built ahead would keep the one the build saw.
export const dynamic = "force-dynamic";

export default async function AboutRoute({ params }: PageProps) {
  setRequestLocale((await params).locale);
  return <AboutPage contact={siteContact()} />;
}
