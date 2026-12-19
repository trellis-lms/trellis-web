import { createLocalizedMetadata } from "@/i18n/metadata";
import { setRequestLocale } from "next-intl/server";
import { GradingQueuePage } from "@/features/learning/studio/grading/GradingQueuePage";
import type { Locale } from "@/i18n/routing";

type PageProps = { params: Promise<{ locale: Locale }> };

export const generateMetadata = createLocalizedMetadata("instructor.grading.title");

export default async function GradingRoute({ params }: PageProps) {
  setRequestLocale((await params).locale);
  return <GradingQueuePage />;
}
