import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { NEW_CLASS_PARAM } from "@/shared/constants/routes/studio.routes";
import { TeachingGroupsPage } from "@/features/learning/studio/groups/TeachingGroupsPage";
export const generateMetadata = createLocalizedMetadata("instructor.groups.title");
export default async function GroupsRoute({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!mockedDomains().has(MOCK_DOMAIN.AUTH)) notFound();
  return <TeachingGroupsPage opensEditor={(await searchParams)[NEW_CLASS_PARAM] !== undefined} />;
}
