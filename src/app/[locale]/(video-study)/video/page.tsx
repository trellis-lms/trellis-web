import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { VideoLibraryPage } from "@/features/learning/learner/video/pages/VideoLibraryPage";
import { VideoFocusShell } from "../_components/VideoFocusShell";

type PageProps = { params: Promise<{ locale: Locale }> };

export const generateMetadata = createLocalizedMetadata("videoStudy.meta.libraryTitle");

export default async function VideoLibraryRoute({ params }: PageProps) {
  setRequestLocale((await params).locale);
  return (
    <VideoFocusShell>
      <VideoLibraryPage />
    </VideoFocusShell>
  );
}
