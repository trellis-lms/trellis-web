import { createLocalizedMetadata } from "@/i18n/metadata";
import { setRequestLocale } from "next-intl/server";
import { StudentHome } from "@/features/learning/learner/home/StudentHome";
import type { Locale } from "@/i18n/routing";

type PageProps = { params: Promise<{ locale: Locale }> };

export const generateMetadata = createLocalizedMetadata("learnerClasses.home.title");

export default async function LearnDashboardRoute({ params }: PageProps) {
  setRequestLocale((await params).locale);
  return <StudentHome />;
}
