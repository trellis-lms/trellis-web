"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { useFeatureFlag } from "@/entities/appConfig/appConfig.queries";
import { TRANSCRIPT_STATUSES, VIDEO_STUDY_LIMITS } from "@/entities/learning/videoStudy/videoStudy.constants";
import { toTranscriptView, transcriptStatusOf } from "@/entities/learning/videoStudy/videoStudy.mapping";
import { useVideoTranscript } from "@/entities/learning/videoStudy/videoStudy.queries";
import { VIDEO_STUDY_VIEWS, type VideoStudyView } from "@/shared/constants/routes/videoStudy.routes";
import { VideoOff } from "@/ui/icons/lucide";
import { SCREEN_STATES, type ScreenState } from "@/ui/layout/PageShell";
import { readCapturedTranscript, type CapturedTranscript } from "../capture/capturedTranscripts";
import { BackToLibrary } from "../components/BackToLibrary";
import { resolveVideo } from "../shared/resolveVideo";
import { StudyLoading } from "../study/StudyLoading";
import { StudyScreen } from "../study/StudyScreen";

export type VideoStudyPageProps = {
  videoId: string;
  /** Backend transcript to study; without it the page uses the samples, an upload or listening mode. */
  transcriptId: string | undefined;
  initialTrackId: string | undefined;
  initialTranslationId: string | undefined;
  /** Where to start, from a link to one sentence; it wins over the place the learner stopped at. */
  startMs: number | undefined;
  view: VideoStudyView | undefined;
  /** Development only: replace the transcript with this many synthetic sentences. */
  stressCount: number | undefined;
};

export function VideoStudyPage(props: VideoStudyPageProps) {
  const isEnabled = useFeatureFlag("videoStudy");
  const [isLoaded, setLoaded] = useState(false);
  // `null` once IndexedDB answered that this browser has no listened transcript for the video.
  const [captured, setCaptured] = useState<CapturedTranscript | null | undefined>(undefined);
  const t = useTranslations("videoStudy");
  const remote = useVideoTranscript(props.transcriptId);
  const remoteStatus = remote.data ? transcriptStatusOf(remote.data) : undefined;
  const video = useMemo(() => {
    if (props.transcriptId === undefined) {
      return resolveVideo(props.videoId, props.stressCount, captured ?? undefined);
    }
    // A transcript of another video (an edited URL) is not shown under this player.
    return remote.data && remoteStatus === TRANSCRIPT_STATUSES.READY && remote.data.videoId === props.videoId
      ? toTranscriptView(remote.data)
      : undefined;
  }, [props.transcriptId, props.videoId, props.stressCount, captured, remote.data, remoteStatus]);
  const isRemoteLoading =
    props.transcriptId !== undefined && (remote.isPending || remoteStatus === TRANSCRIPT_STATUSES.PENDING);
  // Bumping the key remounts the screen, which builds a fresh player after an error.
  const [attempt, setAttempt] = useState(0);

  // Stands in for the transcript query until the backend exists; the mock answers instantly otherwise.
  useEffect(() => {
    const timer = window.setTimeout(() => setLoaded(true), VIDEO_STUDY_LIMITS.SIMULATED_LOAD_MS);
    return () => window.clearTimeout(timer);
  }, []);

  // IndexedDB is an external store read once per video; listening keeps its own copy afterwards.
  useEffect(() => {
    let isCurrent = true;
    void readCapturedTranscript(props.videoId).then((record) => {
      if (isCurrent) setCaptured(record ?? null);
    });
    return () => {
      isCurrent = false;
    };
  }, [props.videoId]);

  const isWatchOnly = props.view === VIDEO_STUDY_VIEWS.WATCH;
  let state: ScreenState = SCREEN_STATES.READY;
  if (!isLoaded || captured === undefined || isRemoteLoading) state = SCREEN_STATES.LOADING;
  else if (!video && !isWatchOnly) state = SCREEN_STATES.NOT_FOUND;

  if (!isEnabled) {
    return (
      <section className="py-16">
        <EmptyState
          headingLevel={1}
          icon={<Icon icon={VideoOff} size="lg" />}
          title={t("disabled.title")}
          description={t("disabled.description")}
          actions={<BackToLibrary />}
        />
      </section>
    );
  }
  if (state === SCREEN_STATES.LOADING) return <StudyLoading />;
  if (state === SCREEN_STATES.NOT_FOUND || (!video && !isWatchOnly)) {
    return (
      <section className="py-16">
        <EmptyState
          headingLevel={1}
          icon={<Icon icon={VideoOff} size="lg" />}
          title={t("notFound.title")}
          description={t("notFound.description")}
          actions={<BackToLibrary />}
        />
      </section>
    );
  }
  return (
    <StudyScreen
      // A new transcript (reloaded from the backend) starts the screen over, like a retry does.
      key={`${attempt}:${props.transcriptId ?? ""}`}
      {...props}
      video={video}
      captured={captured ?? undefined}
      isWatchOnly={isWatchOnly}
      onRetry={() => setAttempt((value) => value + 1)}
    />
  );
}
