import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { MistakePracticePage } from "@/features/learning/learner/mistakes/practice/MistakePracticePage";

export const generateMetadata = createLocalizedMetadata("mistakes.practice.metaTitle");

export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  setRequestLocale((await params).locale);
  return <MistakePracticePage />;
}
