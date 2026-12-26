import { Suspense } from "react";
import { PublicVideosPage } from "@/features/learning/learner/video/public/PublicVideosPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("publicVideos.title");

export default function Page() {
  return (
    <Suspense>
      <PublicVideosPage />
    </Suspense>
  );
}
