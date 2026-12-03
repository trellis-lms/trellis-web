import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { InstructorLearnerDetail } from "@/features/learning/studio/students/InstructorLearnerDetail";
export const generateMetadata = createLocalizedMetadata("instructor.management.title");
export default async function Page({ params }: { params: Promise<{ locale: Locale; learnerId: string }> }) {
  const values = await params;
  setRequestLocale(values.locale);
  if (!mockedDomains().has(MOCK_DOMAIN.AUTH)) notFound();
  return <InstructorLearnerDetail learnerId={values.learnerId} />;
}
