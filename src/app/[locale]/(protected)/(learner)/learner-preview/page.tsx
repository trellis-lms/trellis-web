import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { createLocalizedMetadata } from "@/i18n/metadata";
import { StudentHome } from "@/features/learning/learner/home/StudentHome";

export const generateMetadata = createLocalizedMetadata("learnerClasses.home.title");

export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  setRequestLocale((await params).locale);
  return <StudentHome />;
}
