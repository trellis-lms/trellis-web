import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { MistakesPage } from "@/features/learning/learner/mistakes/MistakesPage";

export const generateMetadata = createLocalizedMetadata("mistakes.title");

export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  setRequestLocale((await params).locale);
  return <MistakesPage />;
}
