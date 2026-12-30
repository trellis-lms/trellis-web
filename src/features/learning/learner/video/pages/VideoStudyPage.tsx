"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { TRANSCRIPT_STATUSES, VIDEO_STUDY_LIMITS } from "@/entities/learning/videoStudy/videoStudy.constants";
import {
  failureCodeOf,
  toTranscriptView,
  transcriptStatusOf,
} from "@/entities/learning/videoStudy/videoStudy.mapping";
import { useVideoTranscript } from "@/entities/learning/videoStudy/videoStudy.queries";
import { useStudiedTranscript } from "@/entities/learning/videoStudy/videoStudy.studied";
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
  /** The language asked for, when the video has no captions in it. */
  missingLanguage: string | undefined;
  /** Development only: replace the transcript with this many synthetic sentences. */
  stressCount: number | undefined;
};

export function VideoStudyPage(props: VideoStudyPageProps) {
  const [isLoaded, setLoaded] = useState(false);
  // `null` once IndexedDB answered that this browser has no listened transcript for the video.
  const [captured, setCaptured] = useState<CapturedTranscript | null | undefined>(undefined);
  const t = useTranslations("videoStudy");
  const asked = useVideoTranscript(props.transcriptId);
  const studied = useStudiedTranscript(props.transcriptId);
  const studiedStatus = studied.data ? transcriptStatusOf(studied.data) : undefined;
  const isReady = studiedStatus === TRANSCRIPT_STATUSES.READY;
  // A transcript of another video (an edited URL) is not shown under this player.
  const response = asked.data?.videoId === props.videoId ? asked.data : undefined;
  const video = useMemo(() => {
    if (props.transcriptId === undefined) {
      return resolveVideo(props.videoId, props.stressCount, captured ?? undefined);
    }
    if (!response) return undefined;
    if (isReady && studied.data) return toTranscriptView(studied.data);
    // Until the lines are here only the video's own details are used, never the language asked for.
    return { ...toTranscriptView(response), tracks: [], segmentsByTrack: {} };
  }, [props.transcriptId, props.videoId, props.stressCount, captured, response, isReady, studied.data]);
  const failure =
    studiedStatus === TRANSCRIPT_STATUSES.FAILED && studied.data ? failureCodeOf(studied.data) : undefined;
  const isPendingCaptions = response !== undefined && !isReady && failure === undefined;
  const isRemoteLoading = props.transcriptId !== undefined && asked.isPending;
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
      // The address, not the studied id: captions arriving must not rebuild the player.
      key={`${attempt}:${props.transcriptId ?? ""}`}
      {...props}
      transcriptId={props.transcriptId === undefined ? undefined : isReady ? studied.data?.id : undefined}
      // Only known once the video's own captions stand in for the language asked for.
      missingLanguage={
        props.missingLanguage ?? (asked.data?.fallbackTranscriptId ? asked.data.language : undefined)
      }
      captionWait={{ isPending: isPendingCaptions, failure }}
      video={video}
      captured={captured ?? undefined}
      isWatchOnly={isWatchOnly}
      onRetry={() => setAttempt((value) => value + 1)}
    />
  );
}
