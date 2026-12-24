import { createLocalizedMetadata } from "@/i18n/metadata";
import { setRequestLocale } from "next-intl/server";
import { AboutPage } from "@/features/marketing/pages/AboutPage";
import type { Locale } from "@/i18n/routing";

type PageProps = { params: Promise<{ locale: Locale }> };

export const generateMetadata = createLocalizedMetadata("marketing.about.meta.title");

export default async function AboutRoute({ params }: PageProps) {
  setRequestLocale((await params).locale);
  return <AboutPage />;
}
