import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { TeachingGroupsPage } from "@/features/learning/studio/groups/TeachingGroupsPage";
export const generateMetadata = createLocalizedMetadata("instructor.groups.title");
export default async function GroupsRoute({
  params,
}: {
  params: Promise<{ locale: Locale; cohortId?: string }>;
}) {
  const { locale, cohortId } = await params;
  setRequestLocale(locale);
  if (!mockedDomains().has(MOCK_DOMAIN.AUTH)) notFound();
  return <TeachingGroupsPage cohortId={cohortId} />;
}
