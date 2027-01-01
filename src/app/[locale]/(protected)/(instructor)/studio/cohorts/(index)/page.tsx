import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { isClassesMocked, mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { NEW_CLASS_PARAM } from "@/shared/constants/routes/studio.routes";
import { ClassesScreenSwitch } from "@/features/learning/studio/groups/live/ClassesScreenSwitch";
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
  const opensEditor = (await searchParams)[NEW_CLASS_PARAM] !== undefined;
  // The sample screens need the sample sign-in; the server screens need a real one.
  if (isClassesMocked() && !mockedDomains().has(MOCK_DOMAIN.AUTH)) notFound();
  return <ClassesScreenSwitch opensEditor={opensEditor} />;
}
