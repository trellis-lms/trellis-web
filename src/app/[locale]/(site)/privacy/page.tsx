import { setRequestLocale } from "next-intl/server";
import { LegalPage } from "@/features/legal/pages/LegalPage";
import { LEGAL_DOCUMENTS } from "@/features/legal/shared/legal.constants";
import { siteContact } from "@/features/marketing/shared/site.contact";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";

type PageProps = { params: Promise<{ locale: Locale }> };

export const generateMetadata = createLocalizedMetadata("legal.privacy.title", {
  publicPath: SITE_ROUTES.privacy,
});

// The contact is a runtime setting: a page built ahead would keep the one the build saw.
export const dynamic = "force-dynamic";

export default async function PrivacyRoute({ params }: PageProps) {
  setRequestLocale((await params).locale);
  return <LegalPage document={LEGAL_DOCUMENTS.PRIVACY} contact={siteContact()} />;
}
