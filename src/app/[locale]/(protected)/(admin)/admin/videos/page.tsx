import { Suspense } from "react";
import { AdminVideosPage } from "@/features/admin/videos/AdminVideosPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("publicVideos.admin.title");

export default function Page() {
  return (
    <Suspense>
      <AdminVideosPage />
    </Suspense>
  );
}
