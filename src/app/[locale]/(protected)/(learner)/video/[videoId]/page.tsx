import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { VIDEO_STUDY_QUERY, VIDEO_STUDY_VIEWS } from "@/shared/constants/routes/videoStudy.routes";
import { VideoStudyPage } from "@/features/learning/learner/video/pages/VideoStudyPage";
import { MISSING_LANGUAGE_QUERY } from "@/features/learning/learner/video/translation/translation.constants";

const MS_PER_SECOND = 1000;

type PageProps = {
  params: Promise<{ locale: Locale; videoId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const generateMetadata = createLocalizedMetadata("videoStudy.meta.studyTitle");

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * The video id comes from the URL and the page looks it up in the fixtures (there is no backend
 * yet); an id the fixtures and the learner's uploads do not know renders the not-found state.
 */
export default async function VideoStudyRoute({ params, searchParams }: PageProps) {
  const { locale, videoId } = await params;
  setRequestLocale(locale);
  const query = await searchParams;
  const view =
    firstValue(query[VIDEO_STUDY_QUERY.VIEW]) === VIDEO_STUDY_VIEWS.WATCH
      ? VIDEO_STUDY_VIEWS.WATCH
      : undefined;
  // Synthetic long transcript for measuring rendering; ignored in production builds.
  const stress = Number(firstValue(query[VIDEO_STUDY_QUERY.STRESS]));
  const stressCount =
    process.env.NODE_ENV !== "production" && Number.isInteger(stress) && stress > 0 ? stress : undefined;
  const startSeconds = Number(firstValue(query[VIDEO_STUDY_QUERY.START]));
  const startMs =
    Number.isFinite(startSeconds) && startSeconds > 0 ? startSeconds * MS_PER_SECOND : undefined;
  return (
    <VideoStudyPage
      videoId={decodeURIComponent(videoId)}
      transcriptId={firstValue(query[VIDEO_STUDY_QUERY.TRANSCRIPT])}
      initialTrackId={firstValue(query[VIDEO_STUDY_QUERY.TRACK])}
      initialTranslationId={firstValue(query[VIDEO_STUDY_QUERY.TRANSLATION])}
      startMs={startMs}
      missingLanguage={firstValue(query[MISSING_LANGUAGE_QUERY])}
      view={view}
      stressCount={stressCount}
    />
  );
}
