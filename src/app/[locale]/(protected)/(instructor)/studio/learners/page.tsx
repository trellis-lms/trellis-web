import { createLocalizedMetadata } from "@/i18n/metadata";
import { setRequestLocale } from "next-intl/server";
import { LearnersPage } from "@/features/learning/studio/learners/LearnersPage";
import type { Locale } from "@/i18n/routing";

type PageProps = { params: Promise<{ locale: Locale }> };

export const generateMetadata = createLocalizedMetadata("instructor.management.title");

export default async function LearnersRoute({ params }: PageProps) {
  setRequestLocale((await params).locale);
  return <LearnersPage />;
}
