import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { QuestionImportPage } from "@/features/learning/studio/questions/QuestionImportPage";
export const generateMetadata = createLocalizedMetadata("instructor.integrations.importTitle");
export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  setRequestLocale((await params).locale);
  if (!mockedDomains().has(MOCK_DOMAIN.AUTH)) notFound();
  return <QuestionImportPage />;
}
