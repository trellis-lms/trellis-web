import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { AssessmentCatalogPage } from "@/features/learning/studio/assessments/AssessmentCatalogPage";
export const generateMetadata = createLocalizedMetadata("instructor.assessments.title");
export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  const values = await params;
  setRequestLocale(values.locale);
  if (!mockedDomains().has(MOCK_DOMAIN.AUTH)) notFound();
  return <AssessmentCatalogPage />;
}
