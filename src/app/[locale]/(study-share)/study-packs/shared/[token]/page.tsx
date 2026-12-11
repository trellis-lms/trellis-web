import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { Locale } from "@/i18n/routing";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { PublicStudyPackPage } from "@/features/learning/shared/studyPacks/PublicStudyPackPage";
import { getLearningComponentMessages } from "@/features/learning/shared/LearningInternationalization";
export const metadata: Metadata = { robots: { index: false, follow: false } };
export default async function SharedStudyPackPage({
  params,
}: {
  params: Promise<{ locale: Locale; token: string }>;
}) {
  const { locale, token } = await params;
  setRequestLocale(locale);
  if (!mockedDomains().has(MOCK_DOMAIN.AUTH)) notFound();
  let id: string;
  try {
    id = decodeURIComponent(token);
  } catch {
    notFound();
  }
  return <PublicStudyPackPage token={id} messages={await getLearningComponentMessages()} />;
}
