"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { useRouter } from "@/i18n/navigation";
import { DEFAULT_LOCALE, LOCALES } from "@/i18n/routing";
import { useFeatureFlag } from "@/entities/appConfig/appConfig.queries";
import { useLatest } from "@/shared/hooks/useLatest";
import { getApiErrorMessage } from "@/shared/api/errors";
import { VIDEO_LIBRARY_ERROR_MESSAGES } from "@/entities/learning/videoStudy/library/videoLibrary.constants";
import {
  useAddVideoNote,
  useDeleteVideoNote,
  useRemoveLibraryVideo,
  useUpdateVideoNote,
  useVideoNotes,
} from "@/entities/learning/videoStudy/library/videoLibrary.queries";
import {
  VIDEO_STUDY_ROUTES,
  type VideoStudyView,
  VIDEO_STUDY_VIEWS,
} from "@/shared/constants/routes/videoStudy.routes";
import { YOUTUBE_HOSTS, YOUTUBE_VIDEO_ID_PATTERN } from "@/shared/constants/youtube.constants";
import {
  CONTENT_LANGUAGES,
  PRACTICE_KIND_MODES,
  STUDY_MODES,
  SUBTITLE_VISIBILITY,
  TRACK_KINDS,
  TRANSCRIPT_STATUSES,
  TRANSLATION_ENGINES,
  PRACTICE_EXERCISE_KINDS,
  SELF_RATINGS,
  VIDEO_STUDY_LIMITS,
  type SelfRating,
  type StudyMode,
  type SubtitleVisibility,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import { buildStressSegments, findVideoFixture } from "@/entities/learning/videoStudy/videoStudy.fixtures";
import { toTranscriptView, transcriptStatusOf } from "@/entities/learning/videoStudy/videoStudy.mapping";
import {
  useRetryServerTranslation,
  useSaveTranslation,
  useServerTranslation,
  useStoredTranslation,
  useVideoTranscript,
} from "@/entities/learning/videoStudy/videoStudy.queries";
import {
  findActiveSegmentIndex,
  findSegmentAtOrAfter,
  tokenizeText,
} from "@/entities/learning/videoStudy/videoStudy.selectors";
import type {
  CaptionTrack,
  TranscriptSegment,
  TranscriptView,
} from "@/entities/learning/videoStudy/videoStudy.types";
import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  ExternalLink,
  Languages,
  VideoOff,
} from "@/ui/icons/lucide";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { Container } from "@/ui/layout/Container";
import { SCREEN_STATES, type ScreenState } from "@/ui/layout/PageShell";
import { cn } from "@/ui/lib/cn";
import { CAPTURE_TRACK_ID, CAPTURE_LANGUAGES } from "../capture/capture.constants";
import { CapturePanel } from "../capture/CapturePanel";
import { LiveRows } from "../capture/LiveFeedback";
import { machineTranslationOptions } from "../translation/machineTranslationOptions";
import { machineTranslationTarget } from "../translation/translation.constants";
import { useStudyCapabilities } from "../hooks/useStudyCapabilities";
import { TRANSLATION_SOURCES } from "../shared/studyCapabilities";
import { ServerTranslationStatus } from "../translation/ServerTranslationStatus";
import { TranslationStatusLine } from "../translation/TranslationStatusLine";
import { useBrowserTranslation } from "../translation/useBrowserTranslation";
import { readCapturedTranscript, type CapturedTranscript } from "../capture/capturedTranscripts";
import { useTabTranscription } from "../capture/useTabTranscription";
import { ClozePanel } from "../components/ClozePanel";
import { ReloadTranscriptButton } from "../components/ReloadTranscriptButton";
import { CurrentCaption } from "../components/CurrentCaption";
import { DictationPanel } from "../components/DictationPanel";
import { NotesPanel } from "../components/NotesPanel";
import { PracticeHistoryPanel } from "../components/PracticeHistoryPanel";
import { PlayerFrame } from "../components/PlayerFrame";
import { SessionSummary } from "../components/SessionSummary";
import { ShadowingPanel } from "../components/ShadowingPanel";
import { StudyControlBar, type AbLoop } from "../components/StudyControlBar";
import { TranscriptPanel, type SelectedWord } from "../components/TranscriptPanel";
import { WordPopoverContent } from "../components/WordPopoverContent";
import { WordsPanel } from "../components/WordsPanel";
import { useCaptionTracks } from "../hooks/useCaptionTracks";
import { useVideoLibrarySync } from "../hooks/useVideoLibrarySync";
import { useVideoStudySession } from "../hooks/useVideoStudySession";
import { SavedSentencesPanel } from "../lesson/SavedSentencesPanel";
import { useSavedSentences } from "../lesson/useSavedSentences";
import type { PracticeEntry } from "@/entities/learning/videoStudy/practice/videoPractice.api";
import { useLatestPractice } from "@/entities/learning/videoStudy/practice/videoPractice.queries";
import { usePracticeAnswers } from "../practice/usePracticeAnswers";
import {
  LOOP_FOREVER,
  PLAYER_ERROR_KINDS,
  useYouTubePlayer,
  type PlayerRange,
} from "../hooks/useYouTubePlayer";
import { readUploadedCaptions } from "../shared/uploadedCaptions";
import { clearRecordings, recordingKey } from "../shared/recordingCache";
import { formatMs } from "../shared/video.format";

const UPLOAD_TRACK_ID = "upload";
const SHORTCUT_IGNORED_TAGS = ["INPUT", "TEXTAREA", "SELECT"];
const ARROW_KEY_WIDGETS = '[role="tab"], [role="slider"], [role="radio"]';
const SHORTCUT = { TOGGLE: " ", PREVIOUS: "ArrowLeft", NEXT: "ArrowRight", LOOP: "r" } as const;
const NO_TRANSLATION = "none";
const FULL_SCORE = 100;
/** A self-rating as a score, so shadowing sits on the same 0..100 scale as the typed exercises. */
const SHADOWING_RATING_SCORES: Record<SelfRating, number> = {
  [SELF_RATINGS.HARD]: 30,
  [SELF_RATINGS.OK]: 70,
  [SELF_RATINGS.GOOD]: FULL_SCORE,
};
const AB_POINTS = { START: "startMs", END: "endMs" } as const satisfies Record<string, keyof AbLoop>;
const MODE_ORDER = Object.values(STUDY_MODES);
const META_CHIP_CLASSES = "rounded-control bg-surface-sunken px-2 py-0.5";
/** The panel groups the three sentence drills under one tab, so four tabs fit its width. */
const PANEL_TABS = {
  TRANSCRIPT: STUDY_MODES.TRANSCRIPT,
  PRACTICE: "practice",
  NOTES: STUDY_MODES.NOTES,
  WORDS: STUDY_MODES.WORDS,
} as const;
const PANEL_TAB_ORDER = Object.values(PANEL_TABS);
const PRACTICE_MODES = [
  STUDY_MODES.SHADOWING,
  STUDY_MODES.DICTATION,
  STUDY_MODES.CLOZE,
  STUDY_MODES.SAVED,
  STUDY_MODES.HISTORY,
] as const;
type PracticeMode = (typeof PRACTICE_MODES)[number];

function isPracticeMode(mode: StudyMode): mode is PracticeMode {
  return PRACTICE_MODES.some((candidate) => candidate === mode);
}

export type VideoStudyPageProps = {
  videoId: string;
  /** Backend transcript to study; without it the page uses the samples, an upload or listening mode. */
  transcriptId: string | undefined;
  initialTrackId: string | undefined;
  initialTranslationId: string | undefined;
  view: VideoStudyView | undefined;
  /** Development only: replace the transcript with this many synthetic sentences. */
  stressCount: number | undefined;
};

/** A video with no transcript of its own: study captions the learner uploaded, or listen to it. */
function unknownVideo(videoId: string, track: CaptionTrack, segments: TranscriptSegment[]): TranscriptView {
  return {
    status: TRANSCRIPT_STATUSES.READY,
    source: {
      videoId,
      title: videoId,
      channel: "",
      durationSeconds: 0,
      excerptStartMs: 0,
      excerptEndMs: 0,
      license: { name: "", evidenceUrl: "", attribution: "" },
      sourceUrl: `${YOUTUBE_HOSTS.script}/watch?v=${videoId}`,
    },
    tracks: [track],
    segmentsByTrack: { [track.id]: segments },
    glossary: {},
  };
}

/**
 * What the page studies: a fixture video, captions the learner uploaded for an unknown one, or,
 * for any other valid YouTube id, listening mode (with what an earlier listen already wrote).
 */
function resolveVideo(
  videoId: string,
  stressCount: number | undefined,
  captured: CapturedTranscript | undefined,
): TranscriptView | undefined {
  const fixture = findVideoFixture(videoId);
  const uploaded = readUploadedCaptions(videoId);
  let base: TranscriptView;
  if (fixture) base = fixture;
  else if (uploaded) {
    base = unknownVideo(
      videoId,
      { id: UPLOAD_TRACK_ID, language: CONTENT_LANGUAGES.UNKNOWN, kind: TRACK_KINDS.MANUAL },
      uploaded,
    );
  } else if (YOUTUBE_VIDEO_ID_PATTERN.test(videoId)) {
    base = unknownVideo(
      videoId,
      {
        id: CAPTURE_TRACK_ID,
        language: captured?.language ?? CAPTURE_LANGUAGES[0],
        kind: TRACK_KINDS.CAPTURED,
      },
      captured?.segments ?? [],
    );
  } else return undefined;
  if (stressCount === undefined) return base;
  const track = base.tracks[0];
  return track
    ? { ...base, segmentsByTrack: { ...base.segmentsByTrack, [track.id]: buildStressSegments(stressCount) } }
    : base;
}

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
      <Container as="main" className="py-16">
        <EmptyState
          headingLevel={1}
          icon={<Icon icon={VideoOff} size="lg" />}
          title={t("disabled.title")}
          description={t("disabled.description")}
          actions={<BackToLibrary />}
        />
      </Container>
    );
  }
  if (state === SCREEN_STATES.LOADING) return <StudyLoading />;
  if (state === SCREEN_STATES.NOT_FOUND || (!video && !isWatchOnly)) {
    return (
      <Container as="main" className="py-16">
        <EmptyState
          headingLevel={1}
          icon={<Icon icon={VideoOff} size="lg" />}
          title={t("notFound.title")}
          description={t("notFound.description")}
          actions={<BackToLibrary />}
        />
      </Container>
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

function BackToLibrary() {
  const t = useTranslations("videoStudy");
  return (
    <Button
      variant="primary"
      href={VIDEO_STUDY_ROUTES.library}
      label={t("focus.backToLibrary")}
      icon={<Icon icon={ArrowLeft} size="sm" />}
    />
  );
}

/** The study screen's shape while the transcript loads: header, stage, controls and the side panel. */
function StudyLoading() {
  const t = useTranslations("videoStudy");
  return (
    <Container as="main" className="py-6 lg:py-8">
      <div role="status" aria-busy="true" aria-label={t("loading")} className="flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-6 w-64 rounded-control" />
          <Skeleton className="h-9 w-full max-w-xl rounded-control" />
        </div>
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-6 xl:grid-cols-[minmax(0,1fr)_27rem]">
          <div className="flex flex-col gap-4">
            <Skeleton className="aspect-video w-full rounded-dialog" />
            <Skeleton className="h-28 w-full rounded-dialog" />
          </div>
          <Skeleton className="h-112 w-full rounded-dialog lg:h-176" />
        </div>
      </div>
    </Container>
  );
}

type StudyScreenProps = VideoStudyPageProps & {
  video: TranscriptView | undefined;
  captured: CapturedTranscript | undefined;
  isWatchOnly: boolean;
  onRetry: () => void;
};

function StudyScreen({
  videoId,
  transcriptId,
  initialTrackId,
  initialTranslationId,
  video,
  captured,
  isWatchOnly,
  onRetry,
}: StudyScreenProps) {
  const t = useTranslations("videoStudy");
  const currentLocale = useLocale();
  const locale = LOCALES.find((candidate) => candidate === currentLocale) ?? DEFAULT_LOCALE;
  const player = useYouTubePlayer(videoId, t("player.label"));
  const { state: playback, controls } = player;

  const transcription = useTabTranscription({
    videoId,
    initial: captured,
    samplePlayback: player.samplePlayback,
  });
  const fixtureTracks = useMemo(() => video?.tracks ?? [], [video]);
  const { tracks: playerTracks } = useCaptionTracks(playback.isReady, player.getOption, fixtureTracks);
  // The listened track's language is whatever the learner picks for Whisper.
  const tracks = playerTracks.map((candidate) =>
    candidate.id === CAPTURE_TRACK_ID ? { ...candidate, language: transcription.language } : candidate,
  );
  const studyTracks = tracks.filter((track) => track.kind !== TRACK_KINDS.TRANSLATED);
  const [trackId, setTrackId] = useState(
    () => studyTracks.find((track) => track.id === initialTrackId)?.id ?? studyTracks[0]?.id ?? "",
  );
  const [translationId, setTranslationId] = useState(() =>
    tracks.some((track) => track.id === initialTranslationId && track.id !== trackId) ||
    (initialTranslationId !== undefined && machineTranslationTarget(initialTranslationId) !== undefined)
      ? (initialTranslationId ?? NO_TRANSLATION)
      : NO_TRANSLATION,
  );
  const track: CaptionTrack | undefined = tracks.find((candidate) => candidate.id === trackId);
  const isCaptureTrack = trackId === CAPTURE_TRACK_ID;
  const fixtureSegments = useMemo(() => video?.segmentsByTrack[trackId] ?? [], [video, trackId]);
  const segments: readonly TranscriptSegment[] = isCaptureTrack ? transcription.segments : fixtureSegments;
  const language = track?.language ?? CONTENT_LANGUAGES.UNKNOWN;
  const machineTarget = machineTranslationTarget(translationId);
  // A backend transcript may already have this translation saved by an earlier learner; then it is
  // read, not translated again, and works in browsers without a translator.
  const storedTargets = video?.storedTranslations ?? [];
  const isStored = machineTarget !== undefined && !isCaptureTrack && storedTargets.includes(machineTarget);
  const stored = useStoredTranslation(transcriptId, machineTarget, isStored);
  // Browsers without an on-device translator (Safari, every iOS browser, Firefox) ask the server,
  // which translates a backend transcript once for every learner.
  const canTranslateOnServer = transcriptId !== undefined && !isCaptureTrack;
  const capabilities = useStudyCapabilities();
  // The player pinned over the page on smaller screens; the transcript scrolls its lines below it.
  const stageRef = useRef<HTMLDivElement>(null);
  const isOnServer =
    machineTarget !== undefined &&
    !isStored &&
    canTranslateOnServer &&
    capabilities.isDetected &&
    capabilities.translation === TRANSLATION_SOURCES.SERVER;
  const server = useServerTranslation(transcriptId, machineTarget, isOnServer);
  const retryServer = useRetryServerTranslation();
  const saveTranslation = useSaveTranslation();
  const machine = useBrowserTranslation(
    segments,
    language === CONTENT_LANGUAGES.UNKNOWN ? undefined : language,
    isStored || isOnServer ? undefined : machineTarget,
    (translated) => {
      // Only a backend transcript can be shared; listening mode's transcript stays in this browser.
      if (!transcriptId || !machineTarget || isCaptureTrack) return;
      if (translated.some((segment) => segment.text.length === 0)) return;
      saveTranslation.mutate({
        id: transcriptId,
        language: machineTarget,
        body: { engine: TRANSLATION_ENGINES.BROWSER_ON_DEVICE, segments: [...translated] },
      });
    },
  );
  const storedSegments = useMemo(
    () =>
      stored.data
        ? segments.map((segment, index) => ({
            startMs: segment.startMs,
            endMs: segment.endMs,
            text: stored.data.segments[index]?.text ?? "",
          }))
        : undefined,
    [stored.data, segments],
  );
  const translations =
    machineTarget !== undefined
      ? isStored
        ? storedSegments
        : machine.segments
      : translationId === NO_TRANSLATION
        ? undefined
        : video?.segmentsByTrack[translationId];

  const { session, ...actions } = useVideoStudySession();
  // Answers go to the backend for the learner's progress; an unknown language (an uploaded file)
  // has no supported tag, so those answers are not recorded.
  const recordPracticeAnswer = usePracticeAnswers({ videoId, transcriptId, language });
  const recordAnswer = language === CONTENT_LANGUAGES.UNKNOWN ? () => undefined : recordPracticeAnswer;
  const recordFillBlank = (
    segment: TranscriptSegment,
    answer: { answers: string[]; correctCount: number; totalCount: number },
  ) =>
    recordAnswer({
      kind: PRACTICE_EXERCISE_KINDS.FILL_BLANK,
      segment,
      ...answer,
      score: answer.totalCount === 0 ? 0 : Math.round((answer.correctCount / answer.totalCount) * FULL_SCORE),
    });
  const saved = useSavedSentences(videoId);
  const savedStartMs = useMemo(
    () => new Set(saved.sentences.map((sentence) => sentence.startMs)),
    [saved.sentences],
  );
  // Read through refs so the callback stays the same object: every transcript row is memoised and
  // the page re-renders on each player poll.
  const saveContextRef = useLatest({ segments, translations, language, toggle: saved.toggle });
  const toggleSavedSentence = useCallback(
    (index: number) => {
      const context = saveContextRef.current;
      const segment = context.segments[index];
      if (segment) context.toggle(segment, context.language, context.translations?.[index]?.text);
    },
    [saveContextRef],
  );
  const [mode, setMode] = useState<StudyMode>(STUDY_MODES.TRANSCRIPT);
  const [practiceMode, setPracticeMode] = useState<PracticeMode>(STUDY_MODES.SHADOWING);
  const [visibility, setVisibility] = useState<SubtitleVisibility>(SUBTITLE_VISIBILITY.SHOWN);
  // From the choice, not the data: a saved translation is still loading on the first render.
  const [isBilingual, setBilingual] = useState(translationId !== NO_TRANSLATION);
  const [autoScroll, setAutoScroll] = useState(true);
  const [isLooping, setLooping] = useState(false);
  const [abLoop, setAbLoop] = useState<AbLoop>({ startMs: undefined, endMs: undefined });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [selectedWord, setSelectedWord] = useState<SelectedWord | undefined>(undefined);
  const [noteSeed, setNoteSeed] = useState("");

  const activeIndex = findActiveSegmentIndex(segments, playback.positionMs);
  const [lastActive, setLastActive] = useState(-1);
  if (activeIndex !== lastActive) {
    // The sentence under study follows playback; set during render so no extra frame shows the old one.
    setLastActive(activeIndex);
    if (activeIndex >= 0 && !isLooping) setSelectedIndex(activeIndex);
  }
  const currentIndex = Math.min(selectedIndex, Math.max(segments.length - 1, 0));
  const currentSegment = segments[currentIndex];

  const playRange = useCallback((range: PlayerRange) => controls.playRange(range), [controls]);

  function goTo(index: number, options: { keepLoop: boolean }) {
    const next = Math.min(Math.max(index, 0), segments.length - 1);
    const target = segments[next];
    if (!target) return;
    setSelectedIndex(next);
    setSelectedWord(undefined);
    if (options.keepLoop && isLooping) {
      playRange({ startMs: target.startMs, endMs: target.endMs, plays: LOOP_FOREVER });
    } else {
      controls.clearRange();
      controls.seekToMs(target.startMs);
    }
  }

  /** Seeks to the answered sentence and opens the exercise it was answered in. */
  function practiseAgain(entry: PracticeEntry) {
    const exact = segments.findIndex((segment) => segment.startMs === entry.segmentStartMs);
    goTo(exact >= 0 ? exact : findSegmentAtOrAfter(segments, entry.segmentStartMs), { keepLoop: false });
    const next = PRACTICE_KIND_MODES[entry.kind];
    setPracticeMode(next);
    setMode(next);
  }

  function toggleLoop() {
    if (isLooping) {
      setLooping(false);
      controls.clearRange();
      return;
    }
    if (!currentSegment) return;
    setAbLoop({ startMs: undefined, endMs: undefined });
    setLooping(true);
    playRange({ startMs: currentSegment.startMs, endMs: currentSegment.endMs, plays: LOOP_FOREVER });
  }

  function setPoint(point: keyof AbLoop) {
    const next = { ...abLoop, [point]: playback.positionMs };
    setAbLoop(next);
    if (next.startMs !== undefined && next.endMs !== undefined && next.endMs > next.startMs) {
      setLooping(false);
      playRange({ startMs: next.startMs, endMs: next.endMs, plays: LOOP_FOREVER });
    }
  }

  function clearAb() {
    setAbLoop({ startMs: undefined, endMs: undefined });
    controls.clearRange();
  }

  function openWord(segmentIndex: number, tokenIndex: number) {
    controls.pause();
    setSelectedIndex(segmentIndex);
    setSelectedWord({ segmentIndex, tokenIndex });
  }

  const router = useRouter();
  const openBackendTranscript = useCallback(
    (id: string) => router.replace(VIDEO_STUDY_ROUTES.study(videoId, { transcript: id })),
    [router, videoId],
  );

  // The library on the backend lists what the learner opened and where they stopped; this opens the
  // video there, resumes it and saves the position while it plays.
  useVideoLibrarySync({
    videoId,
    isEnabled: !isWatchOnly,
    details: {
      title: video?.source.title || videoId,
      channelName: video?.source.channel || undefined,
      durationSeconds:
        video && video.source.durationSeconds > 0 ? Math.round(video.source.durationSeconds) : undefined,
      language: language === CONTENT_LANGUAGES.UNKNOWN ? undefined : language,
      transcriptId,
    },
    isPlayerReady: playback.isReady,
    isPlaying: playback.isPlaying,
    positionMs: playback.positionMs,
    seekToMs: controls.seekToMs,
  });

  const tAll = useTranslations();
  const notes = useVideoNotes(videoId, mode === STUDY_MODES.NOTES);
  const addNote = useAddVideoNote(videoId);
  const updateNote = useUpdateVideoNote(videoId);
  const deleteNote = useDeleteVideoNote(videoId);
  const removeFromLibrary = useRemoveLibraryVideo();
  const practice = useLatestPractice(videoId, mode === STUDY_MODES.HISTORY);
  let practiceState: ScreenState = SCREEN_STATES.READY;
  if (practice.isPending) practiceState = SCREEN_STATES.LOADING;
  else if (practice.isError) practiceState = SCREEN_STATES.ERROR;
  else if (practice.data.items.length === 0) practiceState = SCREEN_STATES.EMPTY;
  const actionError = addNote.error ?? updateNote.error ?? deleteNote.error;
  const noteError = { codeMessages: VIDEO_LIBRARY_ERROR_MESSAGES };
  let notesState: ScreenState = SCREEN_STATES.READY;
  if (notes.isPending) notesState = SCREEN_STATES.LOADING;
  else if (notes.isError) notesState = SCREEN_STATES.ERROR;
  else if (notes.data.length === 0) notesState = SCREEN_STATES.EMPTY;

  // Takes are cached only for this visit of this video (shared/recordingCache.ts); leaving deletes them.
  useEffect(() => () => clearRecordings(videoId), [videoId]);

  // Keyboard shortcuts listen on the document, an external system; fields keep their own keys.
  useEffect(() => {
    if (isWatchOnly) return undefined;
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (
        target instanceof HTMLElement &&
        (SHORTCUT_IGNORED_TAGS.includes(target.tagName) || target.isContentEditable)
      ) {
        return;
      }
      if (target instanceof HTMLButtonElement && event.key === SHORTCUT.TOGGLE) return;
      // Tabs and sliders own the arrow keys.
      if (target instanceof HTMLElement && target.closest(ARROW_KEY_WIDGETS)) return;
      if (event.key === SHORTCUT.TOGGLE) controls.toggle();
      else if (event.key === SHORTCUT.PREVIOUS) goTo(currentIndex - 1, { keepLoop: true });
      else if (event.key === SHORTCUT.NEXT) goTo(currentIndex + 1, { keepLoop: true });
      else if (event.key.toLowerCase() === SHORTCUT.LOOP) toggleLoop();
      else return;
      event.preventDefault();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  });

  if (playback.error) {
    return (
      <Container as="main" className="py-16">
        <ErrorState
          title={t(`playerError.${playback.error}.title`)}
          description={t(`playerError.${playback.error}.description`)}
          retryLabel={t("playerError.retry")}
          onRetry={onRetry}
        />
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            href={`${YOUTUBE_HOSTS.script}/watch?v=${encodeURIComponent(videoId)}`}
            target="_blank"
            rel="noreferrer noopener"
            label={t("playerError.openOnYoutube")}
            icon={<Icon icon={ExternalLink} size="sm" />}
          />
          {playback.error === PLAYER_ERROR_KINDS.UNAVAILABLE ? (
            <Button
              variant="secondary"
              size="sm"
              label={t("playerError.removeFromLibrary")}
              isLoading={removeFromLibrary.isPending}
              onClick={() =>
                removeFromLibrary.mutate(videoId, {
                  onSuccess: () => router.push(VIDEO_STUDY_ROUTES.library),
                })
              }
            />
          ) : null}
          <BackToLibrary />
        </div>
        {removeFromLibrary.error ? (
          <p role="alert" className="mt-3 text-center text-sm text-danger">
            {getApiErrorMessage(removeFromLibrary.error, tAll)}
          </p>
        ) : null}
        {playback.error === PLAYER_ERROR_KINDS.CONFIGURATION ? (
          <p className="mt-3 text-center text-xs text-fg-subtle">{t("playerError.configurationHint")}</p>
        ) : null}
      </Container>
    );
  }

  const source = video?.source;
  const isGenerated = track?.kind === TRACK_KINDS.GENERATED;
  const dictationScores = Object.values(session.dictation);
  const dictationAverage =
    dictationScores.length === 0
      ? undefined
      : Math.round(dictationScores.reduce((sum, value) => sum + value, 0) / dictationScores.length);
  const selectedToken = selectedWord
    ? tokenizeText(segments[selectedWord.segmentIndex]?.text ?? "", language)[selectedWord.tokenIndex]
    : undefined;
  const popoverSegment = selectedWord ? segments[selectedWord.segmentIndex] : undefined;
  const glossaryMeaning = selectedToken
    ? video?.glossary[selectedToken.text.toLocaleLowerCase()]?.[locale]
    : undefined;
  const wordsState = session.words.some(
    (word) => word.word === selectedToken?.text && word.startMs === popoverSegment?.startMs,
  );

  const popoverContent =
    selectedToken && popoverSegment ? (
      <WordPopoverContent
        key={`${selectedWord?.segmentIndex}:${selectedWord?.tokenIndex}`}
        word={selectedToken.text}
        sentence={popoverSegment.text}
        glossaryMeaning={glossaryMeaning}
        isSaved={wordsState}
        onSave={(meaning) =>
          actions.saveWord({
            word: selectedToken.text,
            meaning,
            sentence: popoverSegment.text,
            startMs: popoverSegment.startMs,
            endMs: popoverSegment.endMs,
          })
        }
        onNote={() => {
          setNoteSeed(selectedToken.text);
          setSelectedWord(undefined);
          setMode(STUDY_MODES.NOTES);
        }}
        onReplay={() => playRange({ startMs: popoverSegment.startMs, endMs: popoverSegment.endMs, plays: 1 })}
      />
    ) : null;

  const trackOptions = studyTracks.map((candidate) => ({
    value: candidate.id,
    label: t(`languages.${candidate.language}`),
    description: t(`trackKinds.${candidate.kind}`),
  }));
  const translationOptions = [
    { value: NO_TRANSLATION, label: t("ready.noTranslation") },
    ...tracks
      .filter((candidate) => candidate.id !== trackId && candidate.kind !== TRACK_KINDS.GENERATED)
      .map((candidate) => ({ value: candidate.id, label: t(`languages.${candidate.language}`) })),
    // The browser can translate any study language into these, on the device.
    ...machineTranslationOptions(
      language,
      locale,
      { onDevice: t("translation.onDevice"), saved: t("translation.saved"), server: t("translation.server") },
      isCaptureTrack ? [] : storedTargets,
      capabilities.translation,
      canTranslateOnServer,
    ),
  ];

  const languageSelectors = (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5">
      <Selector
        label={t("ready.studyLanguage")}
        isLabelHidden
        size="sm"
        variant="secondary"
        startIcon={BookOpen}
        value={trackId}
        onChange={(value) => {
          setTrackId(value);
          setSelectedIndex(0);
          setSelectedWord(undefined);
          if (value === translationId) setTranslationId(NO_TRANSLATION);
        }}
        options={trackOptions}
        width="100%"
      />
      <Icon icon={ArrowRight} size="sm" color="tertiary" />
      <Selector
        label={t("ready.translationLanguage")}
        isLabelHidden
        size="sm"
        variant="secondary"
        startIcon={Languages}
        value={translationId}
        onChange={(value) => {
          setTranslationId(value);
          setBilingual(value !== NO_TRANSLATION);
        }}
        options={translationOptions}
        width="100%"
      />
    </div>
  );
  const panelTab = isPracticeMode(mode) ? PANEL_TABS.PRACTICE : mode;
  const scrollsItself = mode === STUDY_MODES.TRANSCRIPT && (segments.length > 0 || isCaptureTrack);

  return (
    <main className="flex flex-col px-3 py-3 sm:px-4 lg:min-h-0 lg:flex-1 lg:px-5 lg:py-4">
      {/* One workspace fills the viewport: a header row, then the stage and the study panel side by side. */}
      <div className="flex flex-col overflow-clip rounded-card border border-border bg-surface lg:min-h-0 lg:flex-1">
        <header className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-border px-4 py-3 lg:px-5">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="truncate text-lg font-bold text-fg md:text-xl">{source?.title || videoId}</h1>
            </div>
            {source?.channel ? (
              <ul className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-fg-muted">
                <li className={META_CHIP_CLASSES}>{source.channel}</li>
                {source.license.name ? <li className={META_CHIP_CLASSES}>{source.license.name}</li> : null}
                {source.excerptEndMs > 0 ? (
                  <li className={cn(META_CHIP_CLASSES, "bg-info-subtle text-fg-brand")}>
                    {t("study.excerpt", {
                      from: formatMs(source.excerptStartMs),
                      to: formatMs(source.excerptEndMs),
                    })}
                  </li>
                ) : null}
                {isGenerated ? (
                  <li>
                    <Badge variant="warning" label={t("ready.auto")} />
                  </li>
                ) : null}
              </ul>
            ) : null}
          </div>
          {isWatchOnly ? null : (
            <SessionSummary
              shadowed={Object.keys(session.attempts).length}
              total={segments.length}
              dictationAccuracy={dictationAverage}
              savedWords={session.words.length}
              watchedMs={playback.watchedMs}
            />
          )}
        </header>

        <div className="lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_26rem] lg:grid-rows-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_28rem]">
          <div className="contents lg:flex lg:min-h-0 lg:min-w-0 lg:flex-col lg:border-r lg:border-border">
            <div
              ref={stageRef}
              className="sticky top-0 z-sticky bg-surface lg:static lg:flex lg:min-h-0 lg:flex-1 lg:flex-col"
            >
              <PlayerFrame
                containerRef={player.containerRef}
                isReady={playback.isReady}
                className="lg:aspect-auto lg:min-h-0 lg:flex-1"
              />
              {isWatchOnly ? null : (
                <CurrentCaption
                  // Between sentences (or before play) the sentence under study shows, muted, so the
                  // stage never sits empty.
                  segment={activeIndex >= 0 ? segments[activeIndex] : currentSegment}
                  translation={translations?.[activeIndex >= 0 ? activeIndex : currentIndex]}
                  isUpcoming={activeIndex < 0}
                  visibility={visibility}
                  isBilingual={isBilingual}
                />
              )}
            </div>
            {isWatchOnly ? null : (
              <StudyControlBar
                isPlaying={playback.isPlaying}
                isReady={playback.isReady}
                rate={playback.rate}
                isLooping={isLooping}
                abLoop={abLoop}
                positionMs={playback.positionMs}
                visibility={visibility}
                isBilingual={isBilingual}
                hasTranslation={translations !== undefined}
                autoScroll={autoScroll}
                onToggle={controls.toggle}
                onPrevious={() => goTo(currentIndex - 1, { keepLoop: true })}
                onNext={() => goTo(currentIndex + 1, { keepLoop: true })}
                onRate={controls.setRate}
                onToggleLoop={toggleLoop}
                onSetA={() => setPoint(AB_POINTS.START)}
                onSetB={() => setPoint(AB_POINTS.END)}
                onClearAb={clearAb}
                onVisibility={setVisibility}
                onBilingual={setBilingual}
                onAutoScroll={setAutoScroll}
                transcriptAction={
                  language === CONTENT_LANGUAGES.UNKNOWN ? undefined : (
                    <ReloadTranscriptButton
                      videoId={videoId}
                      language={language}
                      onReady={openBackendTranscript}
                    />
                  )
                }
              />
            )}
          </div>

          {isWatchOnly ? (
            <section className="m-4 flex flex-col gap-4 rounded-card bg-surface-warm p-6 lg:self-start">
              <span className="grid size-10 place-items-center rounded-control bg-surface text-fg">
                <Icon icon={ExternalLink} size="sm" />
              </span>
              <h2 className="text-xl font-semibold text-fg">{t("watchOnly.title")}</h2>
              <p className="text-sm text-fg-muted">{t("watchOnly.description")}</p>
              <div>
                <BackToLibrary />
              </div>
            </section>
          ) : (
            <section
              aria-label={t("panel.label")}
              className="flex min-w-0 flex-col border-t border-border lg:min-h-0 lg:border-t-0"
            >
              <div className="flex flex-col gap-3 border-b border-border px-4 pt-3">
                {languageSelectors}
                {machineTarget !== undefined && !isStored ? (
                  isOnServer ? (
                    <ServerTranslationStatus
                      request={server.data}
                      isError={server.isError || retryServer.isError}
                      isRetrying={retryServer.isPending}
                      onRetry={() => {
                        if (transcriptId) retryServer.mutate({ id: transcriptId, language: machineTarget });
                      }}
                    />
                  ) : (
                    <TranslationStatusLine translation={machine} total={segments.length} />
                  )
                ) : null}
                <TabList
                  value={panelTab}
                  onChange={(value) => {
                    if (value === PANEL_TABS.PRACTICE) setMode(practiceMode);
                    else setMode(MODE_ORDER.find((m) => m === value) ?? STUDY_MODES.TRANSCRIPT);
                  }}
                  size="sm"
                  role="tablist"
                >
                  {PANEL_TAB_ORDER.map((value) => (
                    <Tab
                      key={value}
                      value={value}
                      label={t(`tabs.${value}`)}
                      panelId={`video-panel-${value}`}
                      endContent={
                        value === PANEL_TABS.WORDS && session.words.length > 0 ? (
                          <Badge variant="info" label={String(session.words.length)} />
                        ) : undefined
                      }
                    />
                  ))}
                </TabList>
              </div>

              <div
                role="tabpanel"
                id={`video-panel-${panelTab}`}
                aria-label={t(`tabs.${panelTab}`)}
                tabIndex={0}
                className={cn(
                  "min-w-0 focus-visible:outline-2 focus-visible:outline-ring lg:min-h-0 lg:flex-1",
                  scrollsItself ? "flex flex-col" : "overflow-y-auto p-4",
                )}
              >
                {panelTab === PANEL_TABS.PRACTICE ? (
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <SegmentedControl
                      label={t("tabs.practice")}
                      size="sm"
                      value={practiceMode}
                      onChange={(value) => {
                        const next = PRACTICE_MODES.find((candidate) => candidate === value);
                        if (next) {
                          setPracticeMode(next);
                          setMode(next);
                        }
                      }}
                    >
                      {PRACTICE_MODES.map((value) => (
                        <SegmentedControlItem key={value} value={value} label={t(`tabs.${value}`)} />
                      ))}
                    </SegmentedControl>
                    {mode !== STUDY_MODES.SAVED && mode !== STUDY_MODES.HISTORY && currentSegment ? (
                      <Button
                        variant={savedStartMs.has(currentSegment.startMs) ? "secondary" : "ghost"}
                        size="sm"
                        icon={
                          <Icon
                            icon={savedStartMs.has(currentSegment.startMs) ? BookmarkCheck : BookmarkPlus}
                            size="sm"
                          />
                        }
                        label={
                          savedStartMs.has(currentSegment.startMs)
                            ? t("transcript.unsaveSentence")
                            : t("transcript.saveSentence")
                        }
                        onClick={() => toggleSavedSentence(currentIndex)}
                      />
                    ) : null}
                  </div>
                ) : null}
                {mode === STUDY_MODES.TRANSCRIPT && isCaptureTrack ? (
                  <CapturePanel
                    transcription={transcription}
                    hasSegments={segments.length > 0}
                    className={segments.length > 0 ? "border-b border-border" : undefined}
                  />
                ) : null}
                {segments.length === 0 &&
                mode !== STUDY_MODES.NOTES &&
                mode !== STUDY_MODES.WORDS &&
                mode !== STUDY_MODES.HISTORY &&
                !(mode === STUDY_MODES.TRANSCRIPT && isCaptureTrack) ? (
                  <EmptyState
                    isCompact
                    title={t("transcript.emptyTitle")}
                    description={t("transcript.emptyDescription")}
                  />
                ) : null}
                {mode === STUDY_MODES.TRANSCRIPT && segments.length > 0 ? (
                  <TranscriptPanel
                    segments={segments}
                    translations={isBilingual ? translations : undefined}
                    language={language}
                    activeIndex={activeIndex}
                    positionMs={playback.positionMs}
                    isKaraoke={isGenerated}
                    visibility={visibility}
                    isBilingual={isBilingual}
                    autoScroll={autoScroll}
                    selectedWord={selectedWord}
                    popoverContent={popoverContent}
                    onSeek={(index) => goTo(index, { keepLoop: false })}
                    onWord={openWord}
                    onPopoverClose={() => setSelectedWord(undefined)}
                    savedStartMs={savedStartMs}
                    onToggleSave={toggleSavedSentence}
                    pinnedTopRef={stageRef}
                    footer={
                      isCaptureTrack ? (
                        <LiveRows pending={transcription.pendingSpans} live={transcription.live} />
                      ) : undefined
                    }
                  />
                ) : null}
                {mode === STUDY_MODES.SHADOWING && segments.length > 0 ? (
                  <ShadowingPanel
                    key={currentIndex}
                    segment={currentSegment}
                    index={currentIndex}
                    total={segments.length}
                    attempts={session.attempts}
                    rate={playback.rate}
                    onPlayRange={playRange}
                    onMove={(delta) => goTo(currentIndex + delta, { keepLoop: false })}
                    onRate={(segmentIndex: number, rating: SelfRating, repeats: number) => {
                      actions.recordShadowing({ segmentIndex, rating, repeats });
                      const segment = segments[segmentIndex];
                      if (segment) {
                        recordAnswer({
                          kind: PRACTICE_EXERCISE_KINDS.SHADOWING,
                          segment,
                          answers: [rating],
                          correctCount: rating === SELF_RATINGS.HARD ? 0 : 1,
                          totalCount: 1,
                          score: SHADOWING_RATING_SCORES[rating],
                        });
                      }
                    }}
                    recordingKey={currentSegment ? recordingKey(videoId, currentSegment.startMs) : undefined}
                  />
                ) : null}
                {mode === STUDY_MODES.DICTATION && segments.length > 0 ? (
                  <DictationPanel
                    key={currentIndex}
                    segment={currentSegment}
                    language={language}
                    hasNext={currentIndex < segments.length - 1}
                    onPlayRange={playRange}
                    onChecked={(accuracy, typed) => {
                      actions.recordDictation(currentIndex, accuracy);
                      if (currentSegment) {
                        recordAnswer({
                          kind: PRACTICE_EXERCISE_KINDS.DICTATION,
                          segment: currentSegment,
                          answers: [typed],
                          correctCount: accuracy === FULL_SCORE ? 1 : 0,
                          totalCount: 1,
                          score: accuracy,
                        });
                      }
                    }}
                    onNext={() => goTo(currentIndex + 1, { keepLoop: false })}
                  />
                ) : null}
                {mode === STUDY_MODES.CLOZE && segments.length > 0 ? (
                  <ClozePanel
                    key={currentIndex}
                    onAnswered={(answer) => {
                      if (currentSegment) recordFillBlank(currentSegment, answer);
                    }}
                    segment={currentSegment}
                    language={language}
                    hasNext={currentIndex < segments.length - 1}
                    onPlayRange={playRange}
                    onNext={() => goTo(currentIndex + 1, { keepLoop: false })}
                  />
                ) : null}
                {mode === STUDY_MODES.NOTES ? (
                  <NotesPanel
                    key={noteSeed}
                    notes={notes.data ?? []}
                    state={notesState}
                    errorMessage={notes.error ? getApiErrorMessage(notes.error, tAll, noteError) : undefined}
                    onRetry={() => void notes.refetch()}
                    hasMore={notes.hasNextPage}
                    isLoadingMore={notes.isFetchingNextPage}
                    onLoadMore={() => void notes.fetchNextPage()}
                    positionMs={playback.positionMs}
                    draftSeed={noteSeed}
                    isAdding={addNote.isPending}
                    actionError={actionError ? getApiErrorMessage(actionError, tAll, noteError) : undefined}
                    onAdd={(atMs, text, onSaved) =>
                      addNote.mutate({ atMs: Math.round(atMs), body: text }, { onSuccess: onSaved })
                    }
                    onEdit={(note, text, onSaved) =>
                      updateNote.mutate(
                        { note, body: { atMs: note.atMs, body: text } },
                        { onSuccess: onSaved },
                      )
                    }
                    onRemove={(id) => deleteNote.mutate(id)}
                    onSeek={(atMs) => {
                      const index = findSegmentAtOrAfter(segments, atMs);
                      setSelectedIndex(index);
                      controls.clearRange();
                      controls.seekToMs(atMs);
                    }}
                  />
                ) : null}
                {mode === STUDY_MODES.SAVED ? (
                  <SavedSentencesPanel
                    videoId={videoId}
                    onAnswered={recordFillBlank}
                    sentences={saved.sentences}
                    onPlayRange={playRange}
                    onRemove={saved.remove}
                    onSeek={(startMs) => {
                      setSelectedIndex(findSegmentAtOrAfter(segments, startMs));
                      controls.clearRange();
                      controls.seekToMs(startMs);
                    }}
                  />
                ) : null}
                {mode === STUDY_MODES.HISTORY ? (
                  <PracticeHistoryPanel
                    entries={practice.data?.items ?? []}
                    state={practiceState}
                    errorMessage={practice.error ? getApiErrorMessage(practice.error, tAll) : undefined}
                    onRetry={() => void practice.refetch()}
                    onPractise={practiseAgain}
                  />
                ) : null}
                {mode === STUDY_MODES.WORDS ? (
                  <WordsPanel
                    words={session.words}
                    onRemove={actions.removeWord}
                    onSeek={(startMs) => {
                      controls.clearRange();
                      controls.seekToMs(startMs);
                    }}
                    onPlayRange={playRange}
                  />
                ) : null}
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
