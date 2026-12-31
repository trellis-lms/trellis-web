"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Spinner } from "@astryxdesign/core/Spinner";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useRouter } from "@/i18n/navigation";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useMutationFeedback } from "@/shared/hooks/useMutationFeedback";
import { fieldError } from "@/shared/lib/formStatus";
import {
  VIDEO_STUDY_QUERY,
  VIDEO_STUDY_ROUTES,
  VIDEO_STUDY_VIEWS,
} from "@/shared/constants/routes/videoStudy.routes";
import {
  TRACK_KINDS,
  TRANSCRIPT_REQUEST_ERROR_MESSAGES,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import { RECENT_VIDEOS, findVideoFixture } from "@/entities/learning/videoStudy/videoStudy.fixtures";
import {
  useLibraryVideos,
  useRemoveLibraryVideo,
  useLibraryVideo,
} from "@/entities/learning/videoStudy/library/videoLibrary.queries";
import { parseYoutubeVideoId } from "@/entities/learning/videoStudy/videoStudy.selectors";
import {
  shownLibraryTitle,
  type LibraryVideo,
} from "@/entities/learning/videoStudy/library/videoLibrary.api";
import type { CaptionTrack, TranscriptView } from "@/entities/learning/videoStudy/videoStudy.types";
import { Bookmark, Check, CircleCheck, Link2, Mic, PenLine, Play, Sparkles } from "@/ui/icons/lucide";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { TintCard } from "@/ui/card/TintCard";
import { SCREEN_STATES, type ScreenState } from "@/ui/layout/PageShell";
import { useRecentPractice } from "@/entities/learning/videoStudy/practice/videoPractice.queries";
import { VIDEO_AREA_VIEWS, VideoAreaSwitch } from "../components/VideoAreaSwitch";
import { RecentPracticeSection } from "../components/RecentPracticeSection";
import {
  CAPTURE_LANGUAGES,
  CAPTURE_TRACK_ID,
  isCaptureLanguage,
  type CaptureLanguage,
} from "../capture/capture.constants";
import { CaptionFailureState } from "../components/CaptionFailureState";
import { ContinueWatching } from "../components/ContinueWatching";
import { RecentVideoTile, type RecentVideoEntry } from "../components/RecentVideoTile";
import { useImportLegacyRecentVideos } from "../hooks/useImportLegacyRecentVideos";
import { useStudyCapabilities } from "../hooks/useStudyCapabilities";
import { LISTENING_SOURCES, TRANSLATION_SOURCES, needsHostedCaptions } from "../shared/studyCapabilities";
import { machineTranslationTarget } from "../translation/translation.constants";
import { prepareTranslator } from "../translation/useBrowserTranslation";
import { trackLanguageTag } from "@/entities/learning/videoStudy/videoStudy.mapping";
import { readVideoLink } from "@/features/video-study/shared/readVideoLink";
import { YOUTUBE_WATCH_URL } from "@/shared/constants/youtube.constants";
import { CaptionRequestState } from "../components/CaptionRequestState";
import { useCaptionRequest } from "../hooks/useCaptionRequest";
import {
  initialTranslationOf,
  missingLanguageTranslationOf,
  withMissingLanguage,
} from "../translation/initialTranslation";
import { StudyScreenDemo } from "@/features/video-study/shared/StudyScreenDemo";
import { ShowcaseSceneProvider } from "@/features/video-study/shared/studyDemo.scene";
import { rememberUploadedCaptions } from "../shared/uploadedCaptions";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { CursorPager } from "@/shared/pagination/CursorPager";

// Only somebody with no videos yet sees these, so the rest do not download them.
const PublicSuggestions = dynamic(() =>
  import("../components/PublicSuggestions").then((module) => module.PublicSuggestions),
);

const RECENT_SKELETON_COUNT = 4;
const TINT_VARIANTS = { SHADOWING: "amber", DICTATION: "mint", WORDS: "rose" } as const;
const HIGHLIGHTS = ["transcript", "shadowing", "dictation"] as const;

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
    title: shownLibraryTitle(video),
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
 * the captions (polling), then open the study screen by itself. With
 * the mock backend, unknown videos fail with a code derived from their id (`failureForVideoId`).
 * Uses `useSearchParams`: the route is dynamic.
 */
export function VideoLibraryPage() {
  const t = useTranslations("videoStudy");
  const tAll = useTranslations();
  const router = useRouter();
  const locale = useLocale();
  const params = useSearchParams();
  const capabilities = useStudyCapabilities();
  const canListen = capabilities.listening === LISTENING_SOURCES.TAB_AUDIO;
  const needsComputer = needsHostedCaptions(capabilities);
  // A video the home page passed along. It is filled in, never fetched: a link somebody else sends
  // must not spend the learner's daily limit, and the spoken language would be a guess.
  const captions = useCaptionRequest();
  const [arrivedId] = useState(() => parseYoutubeVideoId(params.get(VIDEO_STUDY_QUERY.LIBRARY_VIDEO) ?? ""));
  const [link, setLink] = useState(() => {
    const videoId = arrivedId ?? captions.resumed?.videoId;
    return videoId ? `${YOUTUBE_WATCH_URL}${videoId}` : "";
  });
  const arrived = useLibraryVideo(arrivedId ?? "", Boolean(arrivedId)).data;
  const formRef = useRef<HTMLFormElement>(null);
  const [inputError, setInputError] = useState<string | undefined>(undefined);
  const [language, setLanguage] = useState<CaptureLanguage>(
    () => captions.resumed?.language ?? CAPTURE_LANGUAGES[0],
  );
  const library = useLibraryVideos();
  const libraryPager = useCursorPages(library);
  const removeVideo = useRemoveLibraryVideo();
  const practice = useRecentPractice();
  const practicePager = useCursorPages(practice);
  const removeFeedback = useMutationFeedback();
  useImportLegacyRecentVideos();

  // The address bar and the focus are outside React: the id is used once, so a reload or Back does
  // not bring it up again, and the next press is the one that fetches.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has(VIDEO_STUDY_QUERY.LIBRARY_VIDEO)) return;
    url.searchParams.delete(VIDEO_STUDY_QUERY.LIBRARY_VIDEO);
    window.history.replaceState(window.history.state, "", url);
    formRef.current?.querySelector<HTMLButtonElement>('button[type="submit"]')?.focus();
  }, []);
  const { current, readyVideo, failure, forget } = captions;
  const videoId = current?.videoId;
  // Accepted: there is a transcript to study, its lines ready or still on their way.
  const isAccepted = captions.transcriptId !== undefined && !failure;
  const isOpening = current?.isOpened === true || (captions.isAskedHere && isAccepted);
  const isPending = captions.isPending || isOpening;
  const requestError = captions.error
    ? getApiErrorMessage(captions.error, tAll, { codeMessages: TRANSCRIPT_REQUEST_ERROR_MESSAGES })
    : undefined;

  const openStudy = (isPressed = false) => {
    const { transcriptId, missingLanguage } = captions;
    if (!current || !transcriptId) return;
    if (!readyVideo) {
      // The lines are still coming: the study screen waits for them with the video already playing.
      // The wait is kept, so coming Back here finds it.
      const waiting = VIDEO_STUDY_ROUTES.study(current.videoId, { transcript: transcriptId });
      router.push(withMissingLanguage(waiting, missingLanguage));
      return;
    }
    const track = studyTracksOf(readyVideo)[0]?.id;
    captions.handOver();
    const translation = missingLanguage
      ? missingLanguageTranslationOf(missingLanguage)
      : track
        ? initialTranslationOf(readyVideo, track, locale)
        : undefined;
    const target = translation ? machineTranslationTarget(translation) : undefined;
    // A missing language pack downloads only from a press, and this one is it.
    const isToTranslate =
      isPressed &&
      target !== undefined &&
      capabilities.translation === TRANSLATION_SOURCES.ON_DEVICE &&
      !readyVideo.storedTranslations?.includes(target);
    if (isToTranslate) prepareTranslator(trackLanguageTag(readyVideo.tracks[0]), target);
    const path = VIDEO_STUDY_ROUTES.study(current.videoId, {
      transcript: transcriptId,
      track,
      translation,
    });
    router.push(withMissingLanguage(path, missingLanguage));
  };
  // Navigation is an external system. Only for a press made on this visit: somebody who left and came
  // back is shown that the video is ready, not taken into it.
  const isToOpen = captions.isAskedHere && isAccepted && !current?.isOpened;
  const openWhenReady = useEffectEvent(openStudy);
  useEffect(() => {
    if (isToOpen) openWhenReady();
  }, [isToOpen]);
  useEffect(() => {
    if (requestError) formRef.current?.querySelector("input")?.focus();
  }, [requestError]);

  /** Back to the form, the link and language as they were. */
  const stopWaiting = () => {
    forget();
    window.requestAnimationFrame(() =>
      formRef.current?.querySelector<HTMLButtonElement>('button[type="submit"]')?.focus(),
    );
  };

  function submit(rawInput: string) {
    const result = readVideoLink(rawInput);
    if (result.error) {
      setInputError(t(`errors.${result.error}`));
      return;
    }
    setInputError(undefined);
    captions.ask(result.videoId, language, needsComputer);
  }

  const samples = RECENT_VIDEOS.flatMap((entry) => {
    const video = findVideoFixture(entry.videoId);
    return video ? [{ video }] : [];
  });
  const saved = (library.data?.pages ?? []).flatMap((page) => page.items.map(savedEntry));
  // What the learner opened comes first; the samples fill in after the last page, once each.
  const opened = new Set(saved.map((entry) => entry.videoId));
  const unopened = library.hasNextPage
    ? []
    : samples
        .filter((sample) => !opened.has(sample.video.source.videoId))
        .map(({ video }) => sampleEntry(video));
  const isLastPage = libraryPager.page === libraryPager.totalPages;
  const recent: RecentVideoEntry[] = [
    ...(libraryPager.items ?? []).map(savedEntry),
    ...(isLastPage ? unopened : []),
  ];
  let recentState: ScreenState = SCREEN_STATES.READY;
  if (library.isPending) recentState = SCREEN_STATES.LOADING;
  else if (library.isError) recentState = SCREEN_STATES.ERROR;
  else if (recent.length === 0) recentState = SCREEN_STATES.EMPTY;
  const practiceEntries = practicePager.items ?? [];
  let practiceState: ScreenState = SCREEN_STATES.READY;
  if (practice.isPending) practiceState = SCREEN_STATES.LOADING;
  else if (practice.isError) practiceState = SCREEN_STATES.ERROR;
  else if (practiceEntries.length === 0) practiceState = SCREEN_STATES.EMPTY;
  const lastOpened = saved[0];

  return (
    <div className="flex flex-col gap-10 pb-12 lg:gap-12">
      <div className="flex flex-col gap-4 pt-2 lg:pt-4">
        <VideoAreaSwitch current={VIDEO_AREA_VIEWS.MINE} />
        <section
          aria-labelledby="video-library-heading"
          className="grid gap-10 rounded-dialog bg-surface-warm px-4 py-5 md:px-12 md:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-14"
        >
          <div className="flex min-w-0 flex-col gap-4 md:gap-6">
            <p className="hidden w-fit items-center gap-2 rounded-control bg-surface px-3 py-1.5 text-xs font-semibold text-fg-brand md:inline-flex">
              <Icon icon={Sparkles} size="xsm" />
              {t("library.eyebrow")}
            </p>
            <h1 id="video-library-heading" className="text-2xl font-bold text-balance text-fg md:text-5xl">
              {t("library.title")}
            </h1>
            <p className="max-w-xl text-base text-fg-muted max-md:order-1 md:text-lg">
              {t("library.description")}
            </p>
            {isPending ? (
              <CaptionRequestState>
                <div role="status" className="flex flex-col items-start gap-3 rounded-card bg-surface p-5">
                  <p className="flex items-center gap-2 text-base font-semibold text-fg">
                    <Spinner size="sm" aria-label={t("pending.fetching")} />
                    {t("pending.fetching")}
                  </p>
                  <p className="text-sm text-fg-muted">{t("pending.slow")}</p>
                  {isOpening ? null : (
                    <Button variant="secondary" label={t("pending.cancel")} onClick={stopWaiting} />
                  )}
                </div>
              </CaptionRequestState>
            ) : failure && videoId ? (
              <CaptionRequestState>
                <CaptionFailureState
                  needsComputer={needsComputer}
                  code={failure}
                  onUploaded={(segments) => {
                    rememberUploadedCaptions(videoId, segments);
                    forget();
                    router.push(VIDEO_STUDY_ROUTES.study(videoId));
                  }}
                  onWatchOnly={() => {
                    forget();
                    router.push(VIDEO_STUDY_ROUTES.study(videoId, { view: VIDEO_STUDY_VIEWS.WATCH }));
                  }}
                  // Listening mode needs a shared tab's audio, which no phone or tablet browser offers.
                  onListen={
                    canListen
                      ? () => {
                          forget();
                          router.push(VIDEO_STUDY_ROUTES.study(videoId, { track: CAPTURE_TRACK_ID }));
                        }
                      : undefined
                  }
                  onRetry={stopWaiting}
                />
              </CaptionRequestState>
            ) : readyVideo ? (
              <div role="status" className="flex flex-col items-start gap-3 rounded-card bg-surface p-5">
                <p className="flex items-center gap-2 text-sm font-semibold text-success">
                  <Icon icon={CircleCheck} size="sm" />
                  {t("ready.title")}
                </p>
                <p className="text-base font-semibold text-fg">{readyVideo.source.title || t("untitled")}</p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="primary"
                    size="lg"
                    label={t("ready.open")}
                    icon={<Icon icon={Play} size="sm" />}
                    onClick={() => openStudy(true)}
                  />
                  <Button variant="ghost" size="lg" label={t("failed.tryAnother")} onClick={stopWaiting} />
                </div>
              </div>
            ) : (
              <>
                {arrived && link.endsWith(arrived.videoId) ? (
                  <div
                    role="status"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-control bg-surface px-3 py-2.5 text-sm text-fg"
                  >
                    {t("library.alreadySaved")}
                    <Button
                      variant="secondary"
                      label={t("library.openSaved")}
                      href={VIDEO_STUDY_ROUTES.study(arrived.videoId, { transcript: arrived.transcriptId })}
                    />
                  </div>
                ) : null}
                <form
                  ref={formRef}
                  className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start"
                  onSubmit={(event) => {
                    event.preventDefault();
                    submit(link);
                  }}
                >
                  {/* A row of its own: beside the preview the link had no room, and its message less. */}
                  <div className="min-w-0 sm:basis-full">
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
                    options={CAPTURE_LANGUAGES.map((code) => ({
                      value: code,
                      label: t(`languages.${code}`),
                    }))}
                  />
                  <Button
                    variant="primary"
                    size="lg"
                    type="submit"
                    label={t("library.start")}
                    icon={<Icon icon={Play} size="sm" />}
                  />
                </form>
                <p className="text-sm text-fg-subtle">{t("library.formats")}</p>
              </>
            )}
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-fg max-md:order-2">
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
          <ShowcaseSceneProvider>
            <StudyScreenDemo />
          </ShowcaseSceneProvider>
        </section>
      </div>

      {lastOpened ? (
        <div>
          <ContinueWatching entry={lastOpened} />
        </div>
      ) : library.isSuccess ? (
        <PublicSuggestions />
      ) : null}

      <div>
        <section aria-labelledby="video-recent-heading" className="flex flex-col gap-6">
          <div className="flex items-end justify-between gap-4">
            <h2 id="video-recent-heading" className="text-2xl font-semibold text-fg md:text-3xl">
              {t("recent.title")}
            </h2>
            {recentState === SCREEN_STATES.READY && !library.hasNextPage ? (
              <p className="text-sm text-fg-subtle">
                {t("recent.count", { count: saved.length + unopened.length })}
              </p>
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
              <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {recent.map((entry) => (
                  <RecentVideoTile
                    key={entry.videoId}
                    entry={entry}
                    onRemove={
                      entry.openedAt ? (videoId) => removeVideo.mutate(videoId, removeFeedback) : undefined
                    }
                  />
                ))}
              </ul>
              <CursorPager pager={libraryPager} />
            </>
          ) : null}
        </section>
      </div>

      <div>
        <RecentPracticeSection
          entries={practiceEntries}
          state={practiceState}
          errorMessage={practice.error ? getApiErrorMessage(practice.error, tAll) : undefined}
          onRetry={() => void practice.refetch()}
          pager={practicePager}
          titles={new Map([...saved, ...unopened].map((entry) => [entry.videoId, entry.title]))}
        />
      </div>

      <div>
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
      </div>
    </div>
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
      className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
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
