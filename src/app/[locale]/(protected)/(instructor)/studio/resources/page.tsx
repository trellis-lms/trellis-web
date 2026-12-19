import { createLocalizedMetadata } from "@/i18n/metadata";
import { setRequestLocale } from "next-intl/server";
import { StudioResourcesPage } from "@/features/learning/studio/resources/StudioResourcesPage";
import type { Locale } from "@/i18n/routing";

type PageProps = { params: Promise<{ locale: Locale }> };

export const generateMetadata = createLocalizedMetadata("instructor.materials.title");

export default async function ResourcesRoute({ params }: PageProps) {
  setRequestLocale((await params).locale);
  return <StudioResourcesPage />;
}
