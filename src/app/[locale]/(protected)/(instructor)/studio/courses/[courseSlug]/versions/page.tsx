import { setRequestLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { InstructorVersionsPage } from "@/features/learning/studio/versions/InstructorVersionsPage";
import type { Locale } from "@/i18n/routing";
type Props = { params: Promise<{ locale: Locale; courseSlug: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "instructor" });
  return { title: t("versions.title") };
}
export default async function VersionsRoute({ params }: Props) {
  const { locale, courseSlug } = await params;
  setRequestLocale(locale);
  if (!mockedDomains().has(MOCK_DOMAIN.AUTH)) notFound();
  return <InstructorVersionsPage courseSlug={courseSlug} />;
}
