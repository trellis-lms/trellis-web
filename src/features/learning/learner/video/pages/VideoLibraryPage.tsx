"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useRouter } from "@/i18n/navigation";
import { useFeatureFlag } from "@/entities/appConfig/appConfig.queries";
import { getApiErrorMessage } from "@/shared/api/errors";
import { fieldError } from "@/shared/lib/formStatus";
import { VIDEO_STUDY_ROUTES, VIDEO_STUDY_VIEWS } from "@/shared/constants/routes/videoStudy.routes";
import { TRACK_KINDS, TRANSCRIPT_STATUSES } from "@/entities/learning/videoStudy/videoStudy.constants";
import { RECENT_VIDEOS, findVideoFixture } from "@/entities/learning/videoStudy/videoStudy.fixtures";
import {
  failureCodeOf,
  toTranscriptView,
  transcriptStatusOf,
} from "@/entities/learning/videoStudy/videoStudy.mapping";
import {
  useLibraryVideos,
  useRemoveLibraryVideo,
} from "@/entities/learning/videoStudy/library/videoLibrary.queries";
import {
  useRequestVideoTranscript,
  useVideoTranscript,
} from "@/entities/learning/videoStudy/videoStudy.queries";
import { parseYoutubeVideoId } from "@/entities/learning/videoStudy/videoStudy.selectors";
import type { LibraryVideo } from "@/entities/learning/videoStudy/library/videoLibrary.api";
import type { CaptionTrack, TranscriptView } from "@/entities/learning/videoStudy/videoStudy.types";
import {
  Bookmark,
  Check,
  CircleCheck,
  Link2,
  Mic,
  PenLine,
  Play,
  Sparkles,
  VideoOff,
} from "@/ui/icons/lucide";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { Container } from "@/ui/layout/Container";
import { TintCard } from "@/ui/card/TintCard";
import { cn } from "@/ui/lib/cn";
import { SCREEN_STATES, type ScreenState } from "@/ui/layout/PageShell";
import { useRecentPractice } from "@/entities/learning/videoStudy/practice/videoPractice.queries";
import { RecentPracticeSection } from "../components/RecentPracticeSection";
import {
  CAPTURE_LANGUAGES,
  CAPTURE_TRACK_ID,
  isCaptureLanguage,
  type CaptureLanguage,
} from "../capture/capture.constants";
import { CaptionFailureState } from "../components/CaptionFailureState";
import { machineTranslationOptions } from "../translation/machineTranslationOptions";
import { ContinueWatching } from "../components/ContinueWatching";
import { RecentVideoTile, type RecentVideoEntry } from "../components/RecentVideoTile";
import { useImportLegacyRecentVideos } from "../hooks/useImportLegacyRecentVideos";
import { useStudyCapabilities } from "../hooks/useStudyCapabilities";
import { LISTENING_SOURCES, needsHostedCaptions } from "../shared/studyCapabilities";
import { VideoPendingSkeleton } from "../components/VideoPendingSkeleton";
import { VideoThumbnail } from "../components/VideoThumbnail";
import { rememberUploadedCaptions } from "../shared/uploadedCaptions";
import { formatMs, thumbnailUrl } from "../shared/video.format";

const NO_TRANSLATION = "none";
const RECENT_SKELETON_COUNT = 3;
const INPUT_ERRORS = { EMPTY: "empty", INVALID: "invalid" } as const;
const TINT_VARIANTS = { SHADOWING: "amber", DICTATION: "mint", WORDS: "rose" } as const;
const HIGHLIGHTS = ["transcript", "shadowing", "dictation"] as const;

/** Which sample lines the hero preview shows, and which of them plays. */
const PREVIEW_FIRST_LINE = 1;
const PREVIEW_LINE_COUNT = 3;
const PREVIEW_ACTIVE_OFFSET = 1;
const PREVIEW_SHADOWED = 12;
const PREVIEW_IMAGE_SIZES = "(min-width: 1024px) 36rem, 100vw";
const WORD_SPLIT = /[^\p{L}\p{N}'’-]+/u;

/** A sample video as a recent-video entry, so samples and opened videos share one tile. */
function sampleEntry(video: TranscriptView): RecentVideoEntry {
  const track = studyTracksOf(video)[0];
  return {
    videoId: video.source.videoId,
    title: video.source.title,
    channel: video.source.channel,
    durationSeconds: video.source.durationSeconds,
    transcriptId: undefined,
    language: track?.language ?? "",
    openedAt: "",
    resumePositionMs: 0,
  };
}

/** A saved video as the library shows it. */
function savedEntry(video: LibraryVideo): RecentVideoEntry {
  return {
    videoId: video.videoId,
    title: video.title,
    channel: video.channelName ?? "",
    durationSeconds: video.durationSeconds ?? 0,
    transcriptId: video.transcriptId,
    language: video.language ?? "",
    openedAt: video.lastOpenedAt,
    resumePositionMs: video.resumePositionMs,
  };
}

/** Tracks a learner can study (not a translation of another track). */
function studyTracksOf(video: TranscriptView): CaptionTrack[] {
  return video.tracks.filter((track) => track.kind !== TRACK_KINDS.TRANSLATED);
}

/**
 * The entry screen: paste a link and the spoken language, wait while the backend's worker fetches
 * the captions (polling), pick the study and translation tracks, then open the study screen. With
 * the mock backend, unknown videos fail with a code derived from their id (`failureForVideoId`).
 */
export function VideoLibraryPage() {
  const t = useTranslations("videoStudy");
  const tAll = useTranslations();
  const router = useRouter();
  const capabilities = useStudyCapabilities();
  const canListen = capabilities.listening === LISTENING_SOURCES.TAB_AUDIO;
  const needsComputer = needsHostedCaptions(capabilities);
  const isEnabled = useFeatureFlag("videoStudy");
  const [link, setLink] = useState("");
  const [inputError, setInputError] = useState<string | undefined>(undefined);
  const [language, setLanguage] = useState<CaptureLanguage>(CAPTURE_LANGUAGES[0]);
  const [trackId, setTrackId] = useState("");
  const [translationId, setTranslationId] = useState(NO_TRANSLATION);
  const requestTranscript = useRequestVideoTranscript();
  const library = useLibraryVideos();
  const removeVideo = useRemoveLibraryVideo();
  const practice = useRecentPractice();
  useImportLegacyRecentVideos();
  const transcriptId = requestTranscript.data?.id;
  const transcript = useVideoTranscript(transcriptId);
  const response = transcript.data;
  const status = response ? transcriptStatusOf(response) : undefined;
  const readyVideo = useMemo(
    () => (response && status === TRANSCRIPT_STATUSES.READY ? toTranscriptView(response) : undefined),
    [response, status],
  );
  const videoId = response?.videoId ?? requestTranscript.variables?.videoId;
  const isPending = requestTranscript.isPending || status === TRANSCRIPT_STATUSES.PENDING;
  const failure = response && status === TRANSCRIPT_STATUSES.FAILED ? failureCodeOf(response) : undefined;
  const apiError = requestTranscript.error ?? transcript.error;
  const requestError = apiError ? getApiErrorMessage(apiError, tAll) : undefined;
  const selectedTrackId = trackId || (readyVideo ? (studyTracksOf(readyVideo)[0]?.id ?? "") : "");

  if (!isEnabled) {
    return (
      <Container as="main" className="py-16">
        <EmptyState
          headingLevel={1}
          icon={<Icon icon={VideoOff} size="lg" />}
          title={t("disabled.title")}
          description={t("disabled.description")}
        />
      </Container>
    );
  }

  function submit(rawInput: string) {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      setInputError(t(`errors.${INPUT_ERRORS.EMPTY}`));
      return;
    }
    const videoId = parseYoutubeVideoId(trimmed);
    if (!videoId) {
      setInputError(t(`errors.${INPUT_ERRORS.INVALID}`));
      return;
    }
    setInputError(undefined);
    setTrackId("");
    setTranslationId(NO_TRANSLATION);
    requestTranscript.mutate({ videoId, language, preferHostedCaptions: needsComputer });
  }

  function reset() {
    requestTranscript.reset();
    setLink("");
  }

  const samples = RECENT_VIDEOS.flatMap((entry) => {
    const video = findVideoFixture(entry.videoId);
    return video ? [{ video }] : [];
  });
  const saved = (library.data?.pages ?? []).flatMap((page) => page.items.map(savedEntry));
  // What the learner opened comes first; the samples fill in after the last page, once each.
  const opened = new Set(saved.map((entry) => entry.videoId));
  const recent: RecentVideoEntry[] = [
    ...saved,
    ...(library.hasNextPage
      ? []
      : samples
          .filter((sample) => !opened.has(sample.video.source.videoId))
          .map(({ video }) => sampleEntry(video))),
  ];
  let recentState: ScreenState = SCREEN_STATES.READY;
  if (library.isPending) recentState = SCREEN_STATES.LOADING;
  else if (library.isError) recentState = SCREEN_STATES.ERROR;
  else if (recent.length === 0) recentState = SCREEN_STATES.EMPTY;
  const practiceEntries = (practice.data?.pages ?? []).flatMap((page) => page.items);
  let practiceState: ScreenState = SCREEN_STATES.READY;
  if (practice.isPending) practiceState = SCREEN_STATES.LOADING;
  else if (practice.isError) practiceState = SCREEN_STATES.ERROR;
  else if (practiceEntries.length === 0) practiceState = SCREEN_STATES.EMPTY;
  const lastOpened = saved[0];
  const preview = samples[0]?.video;

  return (
    <main className="flex flex-col gap-14 pb-16 lg:gap-20">
      <Container className="pt-6 lg:pt-10">
        <section
          aria-labelledby="video-library-heading"
          className="grid gap-10 rounded-dialog bg-surface-warm px-6 py-10 md:px-12 md:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-14"
        >
          <div className="flex min-w-0 flex-col gap-6">
            <p className="inline-flex w-fit items-center gap-2 rounded-control bg-surface px-3 py-1.5 text-xs font-semibold text-fg-brand">
              <Icon icon={Sparkles} size="xsm" />
              {t("library.eyebrow")}
            </p>
            <h1 id="video-library-heading" className="text-4xl font-bold text-fg md:text-5xl">
              {t("library.title")}
            </h1>
            <p className="max-w-xl text-lg text-fg-muted">{t("library.description")}</p>
            <form
              className="flex flex-col gap-3 sm:flex-row sm:items-start"
              onSubmit={(event) => {
                event.preventDefault();
                submit(link);
              }}
            >
              <div className="min-w-0 flex-1">
                <TextInput
                  label={t("library.linkLabel")}
                  isLabelHidden
                  size="lg"
                  value={link}
                  onChange={(value) => {
                    setLink(value);
                    setInputError(undefined);
                  }}
                  placeholder={t("library.linkPlaceholder")}
                  startIcon={Link2}
                  status={fieldError(inputError ?? requestError)}
                  isDisabled={isPending}
                  width="100%"
                  autoComplete="off"
                  hasSpellCheck={false}
                />
              </div>
              <Selector
                label={t("library.languageLabel")}
                isLabelHidden
                size="lg"
                value={language}
                onChange={(value) => {
                  if (isCaptureLanguage(value)) setLanguage(value);
                }}
                options={CAPTURE_LANGUAGES.map((code) => ({ value: code, label: t(`languages.${code}`) }))}
                isDisabled={isPending}
              />
              <Button
                variant="primary"
                size="lg"
                type="submit"
                label={t("library.start")}
                isLoading={isPending}
                icon={<Icon icon={Play} size="sm" />}
              />
            </form>
            <p className="text-sm text-fg-subtle">{t("library.formats")}</p>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-fg">
              {HIGHLIGHTS.map((key) => (
                <li key={key} className="flex items-center gap-2">
                  <span className="grid size-5 place-items-center rounded-full bg-success-subtle text-success">
                    <Icon icon={Check} size="xsm" />
                  </span>
                  {t(`library.highlights.${key}`)}
                </li>
              ))}
            </ul>
          </div>
          {preview ? <HeroPreview video={preview} /> : null}
        </section>
      </Container>

      {videoId === undefined || (!isPending && !failure && !readyVideo) ? null : (
        <Container>
          {isPending ? <VideoPendingSkeleton /> : null}
          {failure ? (
            <CaptionFailureState
              needsComputer={needsComputer}
              code={failure}
              onUploaded={(segments) => {
                rememberUploadedCaptions(videoId, segments);
                router.push(VIDEO_STUDY_ROUTES.study(videoId));
              }}
              onWatchOnly={() =>
                router.push(VIDEO_STUDY_ROUTES.study(videoId, { view: VIDEO_STUDY_VIEWS.WATCH }))
              }
              // Listening mode needs a shared tab's audio, which no phone or tablet browser offers.
              onListen={
                canListen
                  ? () => router.push(VIDEO_STUDY_ROUTES.study(videoId, { track: CAPTURE_TRACK_ID }))
                  : undefined
              }
              onRetry={reset}
            />
          ) : null}
          {readyVideo && transcriptId ? (
            <ReadyPanel
              video={readyVideo}
              trackId={selectedTrackId}
              translationId={translationId}
              onTrackChange={(value) => {
                setTrackId(value);
                if (value === translationId) setTranslationId(NO_TRANSLATION);
              }}
              onTranslationChange={setTranslationId}
              onReset={reset}
              onStart={() =>
                router.push(
                  VIDEO_STUDY_ROUTES.study(videoId, {
                    transcript: transcriptId,
                    track: selectedTrackId,
                    translation: translationId === NO_TRANSLATION ? undefined : translationId,
                  }),
                )
              }
            />
          ) : null}
        </Container>
      )}

      {lastOpened ? (
        <Container>
          <ContinueWatching entry={lastOpened} />
        </Container>
      ) : null}

      <Container>
        <section aria-labelledby="video-recent-heading" className="flex flex-col gap-6">
          <div className="flex items-end justify-between gap-4">
            <h2 id="video-recent-heading" className="text-2xl font-semibold text-fg md:text-3xl">
              {t("recent.title")}
            </h2>
            {recentState === SCREEN_STATES.READY ? (
              <p className="text-sm text-fg-subtle">{t("recent.count", { count: recent.length })}</p>
            ) : null}
          </div>
          {recentState === SCREEN_STATES.LOADING ? <RecentLoading /> : null}
          {recentState === SCREEN_STATES.ERROR ? (
            <ErrorState
              title={t("recent.errorTitle")}
              description={library.error ? getApiErrorMessage(library.error, tAll) : undefined}
              retryLabel={t("recent.retry")}
              onRetry={() => void library.refetch()}
            />
          ) : null}
          {recentState === SCREEN_STATES.EMPTY ? (
            <EmptyState
              icon={<Icon icon={Play} size="lg" />}
              title={t("recent.emptyTitle")}
              description={t("recent.emptyDescription")}
            />
          ) : null}
          {recentState === SCREEN_STATES.READY ? (
            <>
              {removeVideo.error ? (
                <p role="alert" className="text-sm text-danger">
                  {getApiErrorMessage(removeVideo.error, tAll)}
                </p>
              ) : null}
              <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {recent.map((entry) => (
                  <RecentVideoTile
                    key={entry.videoId}
                    entry={entry}
                    onRemove={entry.openedAt ? (videoId) => removeVideo.mutate(videoId) : undefined}
                  />
                ))}
              </ul>
              {library.hasNextPage ? (
                <div className="flex justify-center">
                  <Button
                    variant="secondary"
                    label={t("recent.loadMore")}
                    isLoading={library.isFetchingNextPage}
                    onClick={() => void library.fetchNextPage()}
                  />
                </div>
              ) : null}
            </>
          ) : null}
        </section>
      </Container>

      <Container>
        <RecentPracticeSection
          entries={practiceEntries}
          state={practiceState}
          errorMessage={practice.error ? getApiErrorMessage(practice.error, tAll) : undefined}
          onRetry={() => void practice.refetch()}
          hasMore={practice.hasNextPage}
          isLoadingMore={practice.isFetchingNextPage}
          onLoadMore={() => void practice.fetchNextPage()}
          titles={new Map(recent.map((entry) => [entry.videoId, entry.title]))}
        />
      </Container>

      <Container>
        <section aria-labelledby="video-modes-heading" className="flex flex-col gap-6">
          <h2 id="video-modes-heading" className="text-2xl font-semibold text-fg md:text-3xl">
            {t("modes.title")}
          </h2>
          <ul className="grid gap-5 md:grid-cols-3">
            <li>
              <TintCard
                variant={TINT_VARIANTS.SHADOWING}
                media={<ModeHeader icon={Mic} label={t("modes.shadowing.tag")} />}
                title={t("modes.shadowing.title")}
                body={t("modes.shadowing.body")}
              />
            </li>
            <li>
              <TintCard
                variant={TINT_VARIANTS.DICTATION}
                media={<ModeHeader icon={PenLine} label={t("modes.dictation.tag")} />}
                title={t("modes.dictation.title")}
                body={t("modes.dictation.body")}
              />
            </li>
            <li>
              <TintCard
                variant={TINT_VARIANTS.WORDS}
                media={<ModeHeader icon={Bookmark} label={t("modes.words.tag")} />}
                title={t("modes.words.title")}
                body={t("modes.words.body")}
              />
            </li>
          </ul>
        </section>
      </Container>
    </main>
  );
}

/** The shape of the recent-video grid while the first page loads. */
function RecentLoading() {
  const t = useTranslations("videoStudy.recent");
  return (
    <ul
      role="status"
      aria-busy="true"
      aria-label={t("loading")}
      className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: RECENT_SKELETON_COUNT }, (_, index) => (
        <li key={index}>
          <Skeleton className="h-72 w-full rounded-card" />
        </li>
      ))}
    </ul>
  );
}

function ModeHeader({ icon, label }: { icon: typeof Mic; label: string }) {
  return (
    <div className="flex items-center gap-3 px-6 pt-6 md:px-7">
      <span className="grid size-10 place-items-center rounded-control bg-surface text-fg">
        <Icon icon={icon} size="sm" />
      </span>
      <span className="text-sm font-semibold text-fg">{label}</span>
    </div>
  );
}

/**
 * Decorative product shot built from the first sample video: the player with a caption, three
 * transcript lines with the playing one highlighted, and two floating study chips. Hidden from
 * assistive technology because the copy beside it already says what the screen does.
 */
function HeroPreview({ video }: { video: TranscriptView }) {
  const t = useTranslations("videoStudy.library.preview");
  const studyTrack = studyTracksOf(video)[0];
  const segments = studyTrack ? (video.segmentsByTrack[studyTrack.id] ?? []) : [];
  const lines = segments.slice(PREVIEW_FIRST_LINE, PREVIEW_FIRST_LINE + PREVIEW_LINE_COUNT);
  const active = lines[PREVIEW_ACTIVE_OFFSET];
  const savedWord = active ? longestWord(active.text) : undefined;

  return (
    <div aria-hidden className="relative mx-auto w-full max-w-lg lg:mr-0">
      <div className="flex flex-col gap-3 rounded-dialog border border-border bg-surface p-3">
        <div className="relative aspect-video overflow-hidden rounded-card bg-surface-sunken">
          <Image
            src={thumbnailUrl(video.source.videoId)}
            alt=""
            fill
            unoptimized
            priority
            sizes={PREVIEW_IMAGE_SIZES}
            // The sample films are wider than 16:9 and their thumbnails carry letterbox bars; the
            // decorative preview crops them away.
            className="scale-125 object-cover"
          />
          {active ? (
            <p className="absolute inset-x-6 bottom-4 rounded-control bg-overlay px-3 py-1.5 text-center text-sm font-medium text-on-overlay">
              {active.text}
            </p>
          ) : null}
        </div>
        <ul className="flex flex-col gap-1">
          {lines.map((line, index) => {
            const isActive = index === PREVIEW_ACTIVE_OFFSET;
            return (
              <li
                key={line.startMs}
                className={cn(
                  "grid grid-cols-[2.75rem_minmax(0,1fr)] gap-2 rounded-card px-3 py-2 text-sm",
                  isActive ? "bg-info-subtle text-fg" : "text-fg-muted",
                )}
              >
                <span
                  className={cn(
                    "font-mono text-xs leading-5",
                    isActive ? "font-semibold text-fg-brand" : "text-fg-subtle",
                  )}
                >
                  {formatMs(line.startMs)}
                </span>
                <span className="truncate leading-5">{line.text}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="absolute -top-4 -right-3 hidden items-center gap-2 rounded-card bg-tint-mint px-3 py-2 text-sm font-semibold text-fg sm:flex">
        <Icon icon={Mic} size="sm" />
        {t("shadowing", { done: PREVIEW_SHADOWED, total: segments.length })}
      </p>
      {savedWord ? (
        <p className="absolute -bottom-4 -left-3 hidden items-center gap-2 rounded-card bg-tint-rose px-3 py-2 text-sm font-semibold text-fg sm:flex">
          <Icon icon={Bookmark} size="sm" />
          {t("saved", { word: savedWord })}
        </p>
      ) : null}
    </div>
  );
}

function longestWord(text: string): string | undefined {
  return text
    .split(WORD_SPLIT)
    .filter(Boolean)
    .reduce<string | undefined>(
      (best, word) => (!best || word.length > best.length ? word : best),
      undefined,
    );
}

type ReadyPanelProps = {
  video: TranscriptView;
  trackId: string;
  translationId: string;
  onTrackChange: (value: string) => void;
  onTranslationChange: (value: string) => void;
  onStart: () => void;
  onReset: () => void;
};

/** Shown once captions are known: the video, what to study and what to translate it into. */
function ReadyPanel({
  video,
  trackId,
  translationId,
  onTrackChange,
  onTranslationChange,
  onStart,
  onReset,
}: ReadyPanelProps) {
  const t = useTranslations("videoStudy");
  const locale = useLocale();
  const capabilities = useStudyCapabilities();
  const studyTracks = studyTracksOf(video);
  const selected = studyTracks.find((track) => track.id === trackId);
  const translationOptions = [
    { value: NO_TRANSLATION, label: t("ready.noTranslation") },
    ...video.tracks
      .filter((track) => track.id !== trackId && track.kind !== TRACK_KINDS.GENERATED)
      .map((track) => ({ value: track.id, label: t(`languages.${track.language}`) })),
    ...(selected
      ? machineTranslationOptions(
          selected.language,
          locale,
          {
            onDevice: t("translation.onDevice"),
            saved: t("translation.saved"),
            server: t("translation.server"),
          },
          video.storedTranslations ?? [],
          capabilities.translation,
          // The library studies backend transcripts, which the server can translate.
          true,
        )
      : []),
  ];

  return (
    <section
      aria-labelledby="video-ready-heading"
      className="grid gap-6 rounded-dialog border border-border bg-surface p-4 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] md:p-5 lg:gap-8"
    >
      <VideoThumbnail videoId={video.source.videoId} durationSeconds={video.source.durationSeconds} />
      <div className="flex min-w-0 flex-col gap-5 md:py-1">
        <div className="flex flex-col gap-1.5">
          <p className="flex items-center gap-2 text-sm font-semibold text-success">
            <Icon icon={CircleCheck} size="sm" />
            {t("ready.title")}
          </p>
          <h2 id="video-ready-heading" className="text-xl font-semibold text-fg md:text-2xl">
            {video.source.title}
          </h2>
          <p className="text-sm text-fg-muted">
            {[video.source.channel, video.source.license.name].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-2">
            <Selector
              label={t("ready.studyLanguage")}
              value={trackId}
              onChange={onTrackChange}
              width="100%"
              options={studyTracks.map((track) => ({
                value: track.id,
                label: t(`languages.${track.language}`),
                description: t(`trackKinds.${track.kind}`),
              }))}
            />
            {selected?.kind === TRACK_KINDS.GENERATED ? (
              <p className="flex items-center gap-2 text-xs text-fg-muted">
                <Badge variant="warning" label={t("ready.auto")} />
                {t("ready.autoNote")}
              </p>
            ) : null}
          </div>
          <Selector
            label={t("ready.translationLanguage")}
            value={translationId}
            onChange={onTranslationChange}
            width="100%"
            options={translationOptions}
          />
        </div>
        <div className="mt-auto flex flex-wrap gap-2">
          <Button
            variant="primary"
            size="lg"
            label={t("ready.open")}
            icon={<Icon icon={Play} size="sm" />}
            onClick={onStart}
          />
          <Button variant="ghost" size="lg" label={t("failed.tryAnother")} onClick={onReset} />
        </div>
      </div>
    </section>
  );
}
