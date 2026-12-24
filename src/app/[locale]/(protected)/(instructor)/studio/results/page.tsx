import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { GradebookSwitch } from "@/features/learning/studio/gradebook/GradebookSwitch";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";

type PageProps = { params: Promise<{ locale: Locale }> };

export const generateMetadata = createLocalizedMetadata("gradebook.title");

export default async function GradebookRoute({ params }: PageProps) {
  setRequestLocale((await params).locale);
  return (
    // The filters live in the address, which is only known in the browser.
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-card" />}>
      <GradebookSwitch />
    </Suspense>
  );
}
