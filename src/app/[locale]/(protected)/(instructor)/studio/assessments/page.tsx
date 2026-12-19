import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { EXAM_CATALOG_TAB_PARAM } from "@/shared/constants/routes/studio.routes";
import { AssessmentCatalogPage } from "@/features/learning/studio/assessments/AssessmentCatalogPage";
export const generateMetadata = createLocalizedMetadata("instructor.exams.title");
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const values = await params;
  setRequestLocale(values.locale);
  if (!mockedDomains().has(MOCK_DOMAIN.AUTH)) notFound();
  const tab = (await searchParams)[EXAM_CATALOG_TAB_PARAM];
  return <AssessmentCatalogPage initialTab={typeof tab === "string" ? tab : undefined} />;
}
