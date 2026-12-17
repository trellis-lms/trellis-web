import { createLocalizedMetadata } from "@/i18n/metadata";
import { Suspense } from "react";
import { OverviewPage } from "@/features/overview/pages/OverviewPage";

export const generateMetadata = createLocalizedMetadata("overview.title");

export default function Page() {
  return (
    <Suspense>
      <OverviewPage />
    </Suspense>
  );
}
