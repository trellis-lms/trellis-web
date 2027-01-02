"use client";

import { useIsAreaOpen } from "@/entities/appConfig/appConfig.queries";
import { AREA_SWITCHES } from "@/shared/lib/featureFlags";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { EXERCISE_KINDS } from "@/entities/learning/videoPractice/videoPractice.constants";
import type { ExerciseKind, ExerciseResult } from "@/entities/learning/videoPractice/videoPractice.types";
import type { PracticeEntry } from "@/entities/learning/videoStudy/practice/videoPractice.api";
import {
  CONTENT_LANGUAGES,
  STUDY_PANELS,
  SUBTITLE_VISIBILITY,
  TRACK_KINDS,
  type FailureCode,
  type StudyPanel,
  type SubtitleVisibility,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import { libraryTitle } from "@/entities/learning/videoStudy/library/videoLibrary.api";
import { hasReadings, hasUncertainReadings } from "@/entities/learning/videoStudy/videoStudy.pronunciation";
import {
  findActiveSegmentIndex,
  findSegmentAtOrAfter,
  isSpokenIn,
} from "@/entities/learning/videoStudy/videoStudy.selectors";
import { trackLanguageTag } from "@/entities/learning/videoStudy/videoStudy.mapping";
import { lookupWord } from "@/entities/learning/videoStudy/videoStudy.words";
import type {
  CaptionTrack,
  TranscriptSegment,
  TranscriptView,
} from "@/entities/learning/videoStudy/videoStudy.types";
import { useRouter } from "@/i18n/navigation";
import { DEFAULT_LOCALE, LOCALES } from "@/i18n/routing";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { useLatest } from "@/shared/hooks/useLatest";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { speak, stopSpeaking } from "@/shared/lib/speech";
import { ArrowRight, BookOpen, Check, ExternalLink, Languages } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { PronunciationSwitch } from "../../practice/pronunciation/PronunciationSwitch";
import { usePronunciation } from "../../practice/pronunciation/usePronunciation";
import { CAPTURE_TRACK_ID } from "../capture/capture.constants";
import { CapturePanel } from "../capture/CapturePanel";
import type { CapturedTranscript } from "../capture/capturedTranscripts";
import { LiveRows } from "../capture/LiveFeedback";
import { useTabTranscription } from "../capture/useTabTranscription";
import { BackToLibrary } from "../components/BackToLibrary";
import { CurrentCaption } from "../components/CurrentCaption";
import { PlayerFrame } from "../components/PlayerFrame";
import { ReloadTranscriptButton } from "../components/ReloadTranscriptButton";
import { SessionSummary } from "../components/SessionSummary";
import {
  StudyControlBar,
  StudySettings,
  type AbLoop,
  type StudyControlBarProps,
} from "../components/StudyControlBar";
import { TranscriptPanel, type SelectedWord } from "../components/TranscriptPanel";
import { WordSkeleton } from "../components/WordSkeleton";
import { useForgetCaptionRequest } from "../hooks/useCaptionRequest";
import { useCaptionSize } from "../hooks/useCaptionSize";
import { useCaptionTracks } from "../hooks/useCaptionTracks";
import { useStudyShortcuts } from "../hooks/useStudyShortcuts";
import { NO_TRANSLATION, useStudyTranslation } from "../hooks/useStudyTranslation";
import { FIXED_STUDY_QUERY } from "../shared/phone";
import { TRANSLATION_SOURCES } from "../shared/studyCapabilities";
import { useVideoLibrarySync } from "../hooks/useVideoLibrarySync";
import { useVideoStudySession } from "../hooks/useVideoStudySession";
import { LOOP_FOREVER, useYouTubePlayer, type PlayerRange } from "../hooks/useYouTubePlayer";
import { READINGS_STATES, useReadingSegments } from "../hooks/useReadingSegments";
import { useSavedWords } from "../hooks/useSavedWords";
import { useSavedSentences } from "../lesson/useSavedSentences";
import type { VideoStudyPageProps } from "../pages/VideoStudyPage";
import type { PracticeChoice, PracticeRound } from "../practice/practice.types";
import { useSentencePractice } from "../practice/useSentencePractice";
import { clearRecordings } from "../shared/recordingCache";
import { formatMs } from "../shared/video.format";
import { initialTranslationOf, missingLanguageTranslationOf } from "../translation/initialTranslation";
import { machineTranslationOptions } from "../translation/machineTranslationOptions";
import { MissingLanguageNotice } from "../translation/MissingLanguageNotice";
import { ServerTranslationStatus } from "../translation/ServerTranslationStatus";
import { TranslationUnavailableNotice } from "../translation/TranslationUnavailableNotice";
import { machineTranslationId, machineTranslationTarget } from "../translation/translation.constants";
import { TranslationShownContext } from "../translation/TranslationShown";
import { useTranslationVisibility } from "../translation/useTranslationVisibility";
import { TranslationStatusLine } from "../translation/TranslationStatusLine";
import { CaptionsPending } from "./CaptionsPending";
import { NotesTab } from "./NotesTab";
import { PlayerErrorScreen } from "./PlayerErrorScreen";
import { StudyCaptionFailure } from "./StudyCaptionFailure";
import { useArrivingCaptions } from "./useArrivingCaptions";
import { TrailName } from "@/shared/navigation/TrailName";

// The exercises load when the learner opens the tab: watching a video needs none of them.
const PracticeTab = dynamic(() => import("../practice/PracticeTab").then((mod) => mod.PracticeTab), {
  ssr: false,
  loading: () => <PracticeSkeleton />,
});

function PracticeSkeleton() {
  const t = useTranslations("videoPractice");
  return <Skeleton className="h-72 w-full rounded-card" aria-label={t("loading")} />;
}

// Likewise the tabs that are not open on arrival.
const HistoryTab = dynamic(() => import("./HistoryTab").then((mod) => mod.HistoryTab), { ssr: false });
const WordsPanel = dynamic(() => import("../components/WordsPanel").then((mod) => mod.WordsPanel), {
  ssr: false,
});

// Fetched at the first pressed word.
const WordPopoverContent = dynamic(
  () => import("../components/WordPopoverContent").then((mod) => mod.WordPopoverContent),
  { ssr: false, loading: () => <WordSkeleton /> },
);

// Only phones have it, so it stays out of every computer's first load. The box keeps its line.
const PlayerTransport = dynamic(
  () => import("../components/PlayerTransport").then((mod) => mod.PlayerTransport),
  { ssr: false, loading: () => <div className="h-10" /> },
);

// Only an upright phone folds the settings away, so the fold stays out of the first load too.
const Collapsible = dynamic(() => import("@astryxdesign/core/Collapsible").then((mod) => mod.Collapsible), {
  ssr: false,
  loading: () => <div className="h-9" />,
});

const AB_POINTS = { START: "startMs", END: "endMs" } as const satisfies Record<string, keyof AbLoop>;
const META_CHIP_CLASSES = "rounded-control bg-surface-sunken px-2 py-0.5";
const PANEL_ORDER = Object.values(STUDY_PANELS);

type StudyScreenProps = VideoStudyPageProps & {
  video: TranscriptView | undefined;
  captured: CapturedTranscript | undefined;
  isWatchOnly: boolean;
  /** Where the captions of a backend transcript are while they are not on the screen. */
  captionWait: { isPending: boolean; failure: FailureCode | undefined };
  onRetry: () => void;
};

/** The word whose popup is open, where it was pressed, and whether closing it plays on. */
type OpenedWord = SelectedWord & { isCaption: boolean; resumes: boolean };

const MS_PER_SECOND = 1000;
/** Marks the language selectors, which are both on the page and in a phone's settings sheet. */
const LANGUAGE_SELECTORS_ATTRIBUTE = "data-language-selectors";

/** One video under study: the player and its controls, and the panel of transcript, practice, notes and words. */
export function StudyScreen({
  videoId,
  transcriptId,
  initialTrackId,
  initialTranslationId,
  startMs,
  missingLanguage,
  video,
  captured,
  isWatchOnly,
  captionWait,
  onRetry,
}: StudyScreenProps) {
  const t = useTranslations("videoStudy"),
    tReadings = useTranslations("videoPractice.pronunciation");
  const currentLocale = useLocale();
  const locale = LOCALES.find((candidate) => candidate === currentLocale) ?? DEFAULT_LOCALE;
  const [panel, setPanel] = useState<StudyPanel>(STUDY_PANELS.TRANSCRIPT);
  // Video has no switch of its own, but saving words and sentences belongs to My learning.
  const canKeep = useIsAreaOpen(AREA_SWITCHES.MY_LEARNING);
  const player = useYouTubePlayer(videoId, t("player.label"), {
    hidesCaptions: panel === STUDY_PANELS.PRACTICE,
    // Watch-only has no control bar, so it keeps YouTube's.
    plainOnPhone: !isWatchOnly,
    knownDurationMs: (video?.source.durationSeconds ?? 0) * MS_PER_SECOND,
  });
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
  // Whether this visit began before the lines were here; what a ready address opens with is then decided now.
  const [wasWaiting] = useState(captionWait.isPending);
  const arriving = !trackId ? studyTracks[0] : undefined;
  const track: CaptionTrack | undefined = tracks.find((candidate) => candidate.id === trackId);
  const isCaptureTrack = trackId === CAPTURE_TRACK_ID;
  const fixtureSegments = useMemo(() => video?.segmentsByTrack[trackId] ?? [], [video, trackId]);
  const captionSegments: readonly TranscriptSegment[] = isCaptureTrack
    ? transcription.segments
    : fixtureSegments;
  const { segments, state: readingsState } = useReadingSegments(
    transcriptId,
    track?.sourceTag,
    captionSegments,
  );
  const language = trackLanguageTag(track);
  const isSpokenInVideo = isSpokenIn(video?.source, language);
  const shownState = useTranslationVisibility(missingLanguage !== undefined);
  const translation = useStudyTranslation({
    video,
    transcriptId,
    // Without readings: their arrival must not start a translation over.
    segments: captionSegments,
    language,
    translationId,
    isCaptureTrack,
    isShown: shownState.isShown,
  });
  const { translations, heldTranslations, machineTarget } = translation;
  const isTranslationOff =
    translation.capabilities.translation === TRANSLATION_SOURCES.OFF && !translation.isStored;
  // On an upright phone the screen stands still and only this box, under the player, scrolls.
  const isFixed = useMediaQuery(FIXED_STUDY_QUERY) && !isWatchOnly;
  const scrollerRef = useRef<HTMLDivElement>(null);
  // The player pinned over the page on smaller screens; the transcript scrolls its lines below it.
  const stageRef = useRef<HTMLDivElement>(null);

  const { session, ...actions } = useVideoStudySession();
  const practice = useSentencePractice({
    videoId,
    videoTitle: video?.source.title ?? "",
    transcriptId,
    isSpokenInVideo,
    language,
    segments,
    translations: heldTranslations,
  });
  const savedWords = useSavedWords({
    videoId,
    transcriptId,
    language,
    sessionWords: session.words,
    saveToSession: actions.saveWord,
    removeFromSession: actions.removeWord,
  });
  const saved = useSavedSentences(videoId, {
    videoTitle: video?.source.title ?? "",
    transcriptId,
    isSpokenInVideo,
  });
  const savedStartMs = useMemo(
    () => new Set(saved.sentences.map((sentence) => sentence.startMs)),
    [saved.sentences],
  );
  // Read through refs so the callback stays the same object: every transcript row is memoised and
  // the page re-renders on each player poll.
  const saveContextRef = useLatest({
    segments,
    translations: heldTranslations,
    language,
    practice,
    saved,
  });
  const toggleSavedSentence = useCallback(
    (index: number) => {
      const context = saveContextRef.current;
      const segment = context.segments[index];
      if (!segment) return;
      const isSaved = context.saved.isSaved(segment.startMs);
      context.saved.toggle(segment, context.language, context.translations?.[index]?.text);
      context.practice.setCard(context.practice.toSentence(segment, index), !isSaved);
    },
    [saveContextRef],
  );
  const [practiceChoice, setPracticeChoice] = useState<PracticeChoice>(EXERCISE_KINDS.LISTEN_REPEAT);
  const [round, setRound] = useState<PracticeRound | null>(null);
  const [areReadingsOn] = usePronunciation(language);
  const [captionSize, setCaptionSize] = useCaptionSize();
  const [visibility, setVisibility] = useState<SubtitleVisibility>(SUBTITLE_VISIBILITY.SHOWN);
  // From the choice, not the data: a saved translation is still loading on the first render.
  const [isBilingual, setBilingual] = useState(translationId !== NO_TRANSLATION);
  const [autoScroll, setAutoScroll] = useState(true);
  const [isLooping, setLooping] = useState(false);
  const [abLoop, setAbLoop] = useState<AbLoop>({ startMs: undefined, endMs: undefined });
  const [selectedIndex, setSelectedIndex] = useState(() =>
    startMs === undefined ? 0 : findSegmentAtOrAfter(segments, startMs),
  );
  if (arriving && video) {
    // Set during render, so no frame shows the lines without their language and translation.
    setTrackId(arriving.id);
    const asked = video.tracks.some((candidate) => candidate.id === initialTranslationId)
      ? initialTranslationId
      : undefined;
    const opening =
      translationId !== NO_TRANSLATION
        ? translationId
        : (asked ??
          (wasWaiting
            ? missingLanguage
              ? missingLanguageTranslationOf(missingLanguage)
              : initialTranslationOf(video, arriving.id, locale)
            : undefined) ??
          NO_TRANSLATION);
    setTranslationId(opening);
    setBilingual(opening !== NO_TRANSLATION);
    if (startMs !== undefined) {
      setSelectedIndex(findSegmentAtOrAfter(video.segmentsByTrack[arriving.id] ?? [], startMs));
    }
  }
  useArrivingCaptions({
    isArrived: wasWaiting && trackId !== "",
    transcriptId,
    trackId,
    translationId,
    missingLanguage,
  });
  useForgetCaptionRequest(videoId, wasWaiting && !captionWait.isPending);
  const [selectedWord, setSelectedWord] = useState<OpenedWord | undefined>(undefined);
  const [noteSeed, setNoteSeed] = useState("");

  const activeIndex = findActiveSegmentIndex(segments, playback.positionMs);
  const [lastActive, setLastActive] = useState(-1);
  if (activeIndex !== lastActive) {
    // The sentence under study follows playback; set during render so no extra frame shows the old one.
    setLastActive(activeIndex);
    // An exercise keeps its sentence: moving on by itself would throw away what is being typed.
    if (activeIndex >= 0 && !isLooping && panel !== STUDY_PANELS.PRACTICE) setSelectedIndex(activeIndex);
  }
  const currentIndex = Math.min(selectedIndex, Math.max(segments.length - 1, 0));
  const currentSegment = segments[currentIndex];
  // Between sentences, or before play, the caption shows the sentence under study.
  const captionIndex = activeIndex >= 0 ? activeIndex : currentIndex;

  const playRange = useCallback((range: PlayerRange) => controls.playRange(range), [controls]);

  function playSentence({ text, startMs: from, endMs }: TranscriptSegment, plays: number) {
    if (isSpokenInVideo) {
      playRange({ startMs: from, endMs, plays });
      return;
    }
    controls.pause();
    speak(text, language, { plays, rate: playback.rate });
  }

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
      controls.jumpTo(target.startMs);
    }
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

  function openWord(segmentIndex: number, tokenIndex: number, pressed: string, isCaption = false) {
    const line = segments[segmentIndex]?.text ?? "";
    const word = lookupWord(line, language, tokenIndex, pressed);
    const resumes = selectedWord ? selectedWord.resumes : playback.isPlaying;
    controls.pause();
    setSelectedIndex(segmentIndex);
    setSelectedWord({ segmentIndex, tokenIndex, word, isCaption, resumes });
  }

  function closeWord() {
    if (selectedWord?.resumes) controls.play();
    setSelectedWord(undefined);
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
    isDescribed: !captionWait.isPending && !captionWait.failure,
    details: {
      title: libraryTitle(video?.source.title, videoId),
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
    startMs,
  });

  // Takes are cached only for this visit of this video (shared/recordingCache.ts); leaving deletes them.
  useEffect(() => () => clearRecordings(videoId), [videoId]);
  useEffect(() => stopSpeaking, []);

  useStudyShortcuts({
    isEnabled: !isWatchOnly,
    onToggle: controls.toggle,
    onMove: (delta) => goTo(currentIndex + delta, { keepLoop: true }),
    onToggleLoop: toggleLoop,
  });

  if (playback.error) return <PlayerErrorScreen videoId={videoId} error={playback.error} onRetry={onRetry} />;

  const source = video?.source;
  const isGenerated = track?.kind === TRACK_KINDS.GENERATED;
  const dictationScores = Object.values(session.dictation);
  const dictationAverage =
    dictationScores.length === 0
      ? undefined
      : Math.round(dictationScores.reduce((sum, value) => sum + value, 0) / dictationScores.length);
  const popoverSegment = selectedWord ? segments[selectedWord.segmentIndex] : undefined;
  const glossaryMeaning = selectedWord
    ? video?.glossary[selectedWord.word.toLocaleLowerCase()]?.[locale]
    : undefined;

  const popoverContent =
    selectedWord && popoverSegment ? (
      <WordPopoverContent
        key={`${selectedWord.segmentIndex}:${selectedWord.tokenIndex}`}
        word={selectedWord.word}
        sentence={popoverSegment.text}
        transcriptId={transcriptId}
        language={language}
        targetLanguage={locale}
        glossaryMeaning={glossaryMeaning}
        isSaved={savedWords.isSaved(selectedWord.word, popoverSegment)}
        isBusy={savedWords.isSaving}
        onSave={
          canKeep
            ? (meaning, found) => savedWords.save(selectedWord.word, meaning, popoverSegment, found)
            : undefined
        }
        onPronounced={(said) => savedWords.fillPronunciation(selectedWord.word, popoverSegment, said)}
        onRemove={
          savedWords.remove ? () => savedWords.remove?.(selectedWord.word, popoverSegment) : undefined
        }
        onNote={() => {
          setNoteSeed(selectedWord.word);
          setSelectedWord(undefined);
          setPanel(STUDY_PANELS.NOTES);
        }}
        onReplay={() => playRange({ startMs: popoverSegment.startMs, endMs: popoverSegment.endMs, plays: 1 })}
      />
    ) : null;

  const trackOptions = studyTracks.map((candidate) => ({
    value: candidate.id,
    label:
      candidate.language === CONTENT_LANGUAGES.UNKNOWN && candidate.sourceTag
        ? (new Intl.DisplayNames([locale], { type: "language" }).of(trackLanguageTag(candidate)) ?? "")
        : t(`languages.${candidate.language}`),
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
      isCaptureTrack ? [] : translation.storedTargets,
      translation.capabilities.translation,
      translation.canTranslateOnServer,
    ),
  ];

  const hasNoLines = captionWait.isPending || captionWait.failure !== undefined;
  const needsLines = panel === STUDY_PANELS.TRANSCRIPT || panel === STUDY_PANELS.PRACTICE;
  const hasChoices = translationOptions.length > 1;
  // Where the routing makes none here and none is saved, there is nothing to choose.
  const hasTranslationSelector =
    hasChoices || translation.capabilities.translation !== TRANSLATION_SOURCES.OFF;
  const shownTranslationId = translationOptions.some((option) => option.value === translationId)
    ? translationId
    : NO_TRANSLATION;
  const isTranslationOn = shownState.isShown && shownTranslationId !== NO_TRANSLATION;

  function chooseTranslation(value: string) {
    translation.prepareChoice(value);
    setTranslationId(value);
    setBilingual(value !== NO_TRANSLATION);
    if (value !== NO_TRANSLATION) shownState.setShown(true);
  }

  function toggleTranslation(button: HTMLElement) {
    // Lines above the button change height; the button, under the learner's finger, stays put.
    const top = button.getBoundingClientRect().top;
    const box = (isFixed && scrollerRef.current) || window;
    // In the settings sheet the button does not move with the lines.
    if (!button.closest("dialog"))
      window.requestAnimationFrame(() =>
        window.requestAnimationFrame(() => box.scrollBy(0, button.getBoundingClientRect().top - top)),
      );
    if (isTranslationOn) {
      shownState.setShown(false);
      return;
    }
    shownState.setShown(true);
    setBilingual(true);
    if (shownTranslationId !== NO_TRANSLATION) return;
    const own =
      language === locale
        ? undefined
        : translationOptions.find(
            (option) => option.value === machineTranslationId(locale) || option.value === locale,
          );
    if (own) chooseTranslation(own.value);
    else
      (button.closest("dialog") ?? document)
        .querySelectorAll<HTMLElement>(`[${LANGUAGE_SELECTORS_ATTRIBUTE}] [aria-haspopup="listbox"]`)
        .item(1)
        ?.click();
  }

  const languageSelectors = (
    // Side by side, a phone cuts both language names down to their first word.
    <div
      {...{ [LANGUAGE_SELECTORS_ATTRIBUTE]: true }}
      className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
    >
      <Selector
        label={t("ready.studyLanguage")}
        isLabelHidden
        size="sm"
        variant="secondary"
        startIcon={BookOpen}
        value={trackId}
        onChange={(value) => {
          setTrackId(value);
          setRound(null);
          setSelectedIndex(0);
          setSelectedWord(undefined);
          if (value === translationId) setTranslationId(NO_TRANSLATION);
        }}
        options={trackOptions}
        isDisabled={hasNoLines}
        width="100%"
      />
      {hasTranslationSelector ? (
        <>
          <span className="hidden sm:block">
            <Icon icon={ArrowRight} size="sm" color="tertiary" />
          </span>
          <Selector
            label={t("ready.translationLanguage")}
            isLabelHidden
            size="sm"
            variant="secondary"
            startIcon={Languages}
            // A choice that can no longer be made reads as none, not as an empty selector.
            value={shownTranslationId}
            onChange={chooseTranslation}
            options={translationOptions}
            isDisabled={hasNoLines}
            width="100%"
          />
        </>
      ) : null}
    </div>
  );
  const scrollsItself = panel === STUDY_PANELS.TRANSCRIPT && (segments.length > 0 || isCaptureTrack);
  const isListening = panel === STUDY_PANELS.TRANSCRIPT && isCaptureTrack;
  const readingsExist = hasReadings(segments);
  const showReadings = readingsExist && areReadingsOn;
  // The big caption would give the answer away to an exercise that is about hearing it.
  const isConcealed =
    panel === STUDY_PANELS.PRACTICE &&
    segments.length > 0 &&
    (round !== null || practiceChoice !== EXERCISE_KINDS.SHADOWING);

  function seekTo(atMs: number) {
    setSelectedIndex(findSegmentAtOrAfter(segments, atMs));
    controls.clearRange();
    controls.jumpTo(atMs);
  }

  /** Seeks to the answered sentence and opens the exercise it was answered in. */
  function practiseAgain(entry: PracticeEntry, kind: ExerciseKind | undefined) {
    const exact = segments.findIndex((segment) => segment.startMs === entry.segmentStartMs);
    goTo(exact >= 0 ? exact : findSegmentAtOrAfter(segments, entry.segmentStartMs), { keepLoop: false });
    setRound(null);
    if (kind) setPracticeChoice(kind);
    setPanel(STUDY_PANELS.PRACTICE);
  }

  function openRound(next: PracticeRound | null) {
    setRound(next);
    const target = next?.items[next.position];
    if (target) goTo(target.index, { keepLoop: false });
  }

  function countAnswer(segmentIndex: number, result: ExerciseResult) {
    if (result.kind === EXERCISE_KINDS.SHADOWING && result.selfRating)
      actions.recordShadowing({ segmentIndex, rating: result.selfRating });
    if (result.kind === EXERCISE_KINDS.DICTATION && result.score !== null)
      actions.recordDictation(segmentIndex, result.score);
  }

  // A phone shows them under the controls, so that the video starts higher.
  const summary = (
    <SessionSummary
      shadowed={Object.keys(session.attempts).length}
      total={segments.length}
      dictationAccuracy={dictationAverage}
      savedWords={canKeep ? savedWords.words.length : undefined}
      watchedMs={playback.watchedMs}
    />
  );

  const controlBarProps: StudyControlBarProps = {
    hasOwnTransport: player.phone !== undefined,
    translationToggle:
      shownState.isPhone && hasChoices && !hasNoLines ? (
        <ToggleButton
          size="sm"
          className="min-h-11"
          isPressed={isTranslationOn}
          label={t("controls.translation")}
          icon={<Icon icon={Languages} size="sm" />}
          pressedIcon={<Icon icon={Check} size="sm" />}
          onPressedChange={(_, event) => toggleTranslation(event.currentTarget as HTMLElement)}
        />
      ) : undefined,
    isPlaying: playback.isPlaying,
    isReady: playback.isReady,
    rate: playback.rate,
    isLooping: isLooping,
    abLoop: abLoop,
    positionMs: playback.positionMs,
    visibility: visibility,
    captionSize: captionSize,
    onCaptionSize: setCaptionSize,
    isBilingual: isBilingual,
    hasTranslation: translations !== undefined,
    autoScroll: autoScroll,
    onToggle: controls.toggle,
    onPrevious: () => goTo(currentIndex - 1, { keepLoop: true }),
    onNext: () => goTo(currentIndex + 1, { keepLoop: true }),
    onRate: controls.setRate,
    onToggleLoop: toggleLoop,
    onSetA: () => setPoint(AB_POINTS.START),
    onSetB: () => setPoint(AB_POINTS.END),
    onClearAb: clearAb,
    onVisibility: setVisibility,
    onBilingual: setBilingual,
    onAutoScroll: setAutoScroll,
    readingsSwitch:
      readingsExist || readingsState === READINGS_STATES.PREPARING ? (
        <PronunciationSwitch language={language} isPreparing={!readingsExist} />
      ) : undefined,
    note:
      showReadings && !isConcealed && hasUncertainReadings(segments) ? tReadings("uncertainNote") : undefined,
    transcriptAction:
      language === CONTENT_LANGUAGES.UNKNOWN ? undefined : (
        <ReloadTranscriptButton videoId={videoId} language={language} onReady={openBackendTranscript} />
      ),
  };
  const controlBar = isWatchOnly ? null : <StudyControlBar {...controlBarProps} />;

  const translationNotices = (
    <>
      {missingLanguage && !isCaptureTrack ? (
        <MissingLanguageNotice spoken={language} asked={missingLanguage} translation={translation} />
      ) : null}
      {translation.isServerUnavailable && !translation.isStored ? <TranslationUnavailableNotice /> : null}
      {isTranslationOff ? <p className="text-xs text-fg-muted">{t("translation.off")}</p> : null}
      {shownState.isShown && machineTarget !== undefined && !translation.isStored ? (
        translation.isOnServer ? (
          <ServerTranslationStatus
            request={translation.server.data}
            readAt={translation.server.dataUpdatedAt}
            error={translation.retryServer.error ?? translation.server.error}
            isRetrying={translation.retryServer.isPending}
            onRetry={() => {
              if (transcriptId) translation.retryServer.mutate({ id: transcriptId, language: machineTarget });
            }}
          />
        ) : (
          <TranslationStatusLine translation={translation.machine} total={segments.length} />
        )
      ) : null}
    </>
  );

  return (
    <div
      // The shell holds a screen marked this way to the height of the window.
      data-fixed-screen={isFixed || undefined}
      className={cn(
        "flex flex-col px-3 sm:px-4 lg:min-h-0 lg:flex-1 lg:px-5 lg:py-4",
        isFixed ? "min-h-0 flex-1 py-2" : "py-3",
      )}
    >
      {/* One workspace fills the viewport: a header row, then the stage and the study panel side by side. */}
      <div
        className={cn(
          "flex flex-col overflow-clip rounded-card border border-border bg-surface lg:min-h-0 lg:flex-1",
          isFixed && "min-h-0 flex-1",
        )}
      >
        <header
          className={cn(
            "flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-border px-4 lg:px-5",
            isFixed ? "py-2" : "py-3",
            // A short phone gives these lines to the transcript; the player names the video itself.
            isFixed && "[@media(max-height:700px)]:sr-only",
          )}
        >
          <div className="flex min-w-0 flex-1 basis-72 flex-col gap-1.5">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              {source?.title ? <TrailName name={source.title} /> : null}
              <h1 className="truncate text-lg font-bold text-fg md:text-xl">
                {source?.title || t("untitled")}
              </h1>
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
          {isWatchOnly || shownState.isPhone ? null : summary}
        </header>

        <div
          className={cn(
            "lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_26rem] lg:grid-rows-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_28rem]",
            isFixed && "flex min-h-0 flex-1 flex-col",
          )}
        >
          <div className="contents lg:flex lg:min-h-0 lg:min-w-0 lg:flex-col lg:border-r lg:border-border">
            <div
              ref={stageRef}
              className={cn(
                "bg-surface lg:static lg:flex lg:min-h-0 lg:flex-1 lg:flex-col",
                // A box that scrolls under it leaves nothing to stick over.
                isFixed ? "shrink-0" : "sticky top-0 z-sticky [@media(max-height:500px)]:static",
              )}
            >
              <PlayerFrame
                containerRef={player.containerRef}
                isReady={playback.isReady}
                poster={player.poster}
                // YouTube asks for 200 px at least; a phone turned on its side keeps room for the controls.
                className="min-h-50 lg:aspect-auto lg:min-h-0 lg:flex-1 [@media(max-height:500px)]:aspect-auto [@media(max-height:500px)]:h-[75dvh]"
              />
              {isWatchOnly ? null : (
                <CurrentCaption
                  words={{
                    selectedToken:
                      selectedWord?.isCaption && selectedWord.segmentIndex === captionIndex
                        ? selectedWord.tokenIndex
                        : undefined,
                    popoverContent,
                    onWord: (tokenIndex, word) => openWord(captionIndex, tokenIndex, word, true),
                    onPopoverClose: closeWord,
                  }}
                  // Between sentences (or before play) the sentence under study shows, muted, so the
                  // stage never sits empty.
                  segment={segments[captionIndex]}
                  translation={translations?.[captionIndex]}
                  isUpcoming={activeIndex < 0}
                  visibility={visibility}
                  isBilingual={isBilingual}
                  language={language}
                  showReadings={showReadings}
                  isConcealed={isConcealed}
                  isAwaited={captionWait.isPending}
                  size={captionSize}
                  isPinned={player.phone !== undefined}
                />
              )}
              {/* Pinned with the video: following the transcript must not take the buttons away. */}
              {!isWatchOnly && player.phone ? (
                <div className="border-y border-border px-2 py-1.5">
                  <PlayerTransport
                    state={playback}
                    phone={player.phone}
                    onToggle={controls.toggle}
                    onRate={controls.setRate}
                    onPrevious={() => goTo(currentIndex - 1, { keepLoop: true })}
                    onNext={() => goTo(currentIndex + 1, { keepLoop: true })}
                    settings={
                      <>
                        <div className="px-3">{languageSelectors}</div>
                        <StudySettings {...controlBarProps} isInSheet />
                      </>
                    }
                    onSeek={(atMs) => {
                      // Going elsewhere by hand ends a repeat.
                      setLooping(false);
                      setAbLoop({ startMs: undefined, endMs: undefined });
                      seekTo(atMs);
                    }}
                  />
                </div>
              ) : null}
            </div>
            {isFixed ? null : controlBar}
            {!isWatchOnly && !isFixed && shownState.isPhone ? (
              <div className="border-t border-border px-3 py-3">{summary}</div>
            ) : null}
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
              className={cn(
                "flex min-w-0 flex-col border-t border-border lg:min-h-0 lg:border-t-0",
                isFixed && "min-h-0 flex-1",
              )}
            >
              <div
                className={cn("flex flex-col gap-3 border-b border-border px-4", isFixed ? "pt-1" : "pt-3")}
              >
                {isFixed ? null : languageSelectors}
                {isFixed ? null : translationNotices}
                <TabList
                  value={panel}
                  onChange={(value) => {
                    // Each tab is read from its top, not from where the one before was left.
                    scrollerRef.current?.scrollTo(0, 0);
                    setPanel(PANEL_ORDER.find((candidate) => candidate === value) ?? STUDY_PANELS.TRANSCRIPT);
                  }}
                  size="sm"
                  role="tablist"
                >
                  {PANEL_ORDER.filter((value) => canKeep || value !== STUDY_PANELS.WORDS).map((value) => (
                    <Tab
                      key={value}
                      value={value}
                      label={t(`tabs.${value}`)}
                      panelId={`video-panel-${value}`}
                      endContent={
                        value === STUDY_PANELS.WORDS && savedWords.words.length > 0 ? (
                          <Badge variant="info" label={String(savedWords.words.length)} />
                        ) : undefined
                      }
                    />
                  ))}
                </TabList>
              </div>

              {/* On a desktop this wrapper is not there; on an upright phone it is the box that scrolls. */}
              <div
                ref={scrollerRef}
                className={isFixed ? "min-h-0 flex-1 overflow-y-auto overscroll-contain" : "contents"}
              >
                {isFixed ? (
                  <>
                    <Collapsible
                      className="border-b border-border py-2"
                      defaultIsOpen={false}
                      trigger={<span className="px-3 text-sm font-semibold">{t("controls.settings")}</span>}
                    >
                      <div className="flex flex-col pt-2">
                        {controlBar}
                        <div className="flex flex-col gap-3 px-3 pt-3">
                          {languageSelectors}
                          {summary}
                        </div>
                      </div>
                    </Collapsible>
                    <div className="flex flex-col gap-2 px-4 pt-2 empty:hidden">{translationNotices}</div>
                  </>
                ) : null}
                <div
                  role="tabpanel"
                  id={`video-panel-${panel}`}
                  aria-label={t(`tabs.${panel}`)}
                  tabIndex={0}
                  className={cn(
                    "min-w-0 focus-visible:outline-2 focus-visible:outline-ring lg:min-h-0 lg:flex-1",
                    scrollsItself ? "flex flex-col" : "overflow-y-auto p-4",
                  )}
                >
                  {isListening ? (
                    <CapturePanel
                      transcription={transcription}
                      hasSegments={segments.length > 0}
                      className={segments.length > 0 ? "border-b border-border" : undefined}
                    />
                  ) : null}
                  {needsLines && captionWait.isPending ? <CaptionsPending /> : null}
                  {needsLines && captionWait.failure ? (
                    <StudyCaptionFailure videoId={videoId} code={captionWait.failure} />
                  ) : null}
                  {segments.length === 0 && !hasNoLines && !isListening && needsLines ? (
                    <EmptyState
                      isCompact
                      title={t("transcript.emptyTitle")}
                      description={t("transcript.emptyDescription")}
                    />
                  ) : null}
                  {panel === STUDY_PANELS.TRANSCRIPT && segments.length > 0 ? (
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
                      selectedWord={selectedWord?.isCaption ? undefined : selectedWord}
                      popoverContent={popoverContent}
                      onSeek={(index) => goTo(index, { keepLoop: false })}
                      onWord={openWord}
                      onPopoverClose={closeWord}
                      savedStartMs={savedStartMs}
                      onToggleSave={canKeep ? toggleSavedSentence : undefined}
                      mastery={practice.mastery}
                      showReadings={showReadings}
                      size={captionSize}
                      pinnedTopRef={stageRef}
                      scrollerRef={isFixed ? scrollerRef : undefined}
                      footer={
                        isCaptureTrack ? (
                          <LiveRows pending={transcription.pendingSpans} live={transcription.live} />
                        ) : undefined
                      }
                    />
                  ) : null}
                  {panel === STUDY_PANELS.PRACTICE && segments.length > 0 ? (
                    <TranslationShownContext value={shownState.isShown}>
                      <PracticeTab
                        videoId={videoId}
                        practice={practice}
                        segments={segments}
                        index={currentIndex}
                        rate={playback.rate}
                        showReadings={showReadings}
                        choice={practiceChoice}
                        round={round}
                        savedSentences={saved.sentences}
                        isSaved={currentSegment !== undefined && savedStartMs.has(currentSegment.startMs)}
                        onChoice={setPracticeChoice}
                        onRound={openRound}
                        onMove={(delta) => goTo(currentIndex + delta, { keepLoop: false })}
                        onToggleSave={canKeep ? () => toggleSavedSentence(currentIndex) : undefined}
                        onRemoveSaved={(sentence) => {
                          saved.remove(sentence.id);
                          practice.setCard(practice.toSentence(sentence, 0), false);
                        }}
                        onSeek={seekTo}
                        isSpokenInVideo={isSpokenInVideo}
                        onPlaySentence={playSentence}
                        onAnswered={countAnswer}
                      />
                    </TranslationShownContext>
                  ) : null}
                  {panel === STUDY_PANELS.NOTES ? (
                    <NotesTab
                      key={noteSeed}
                      videoId={videoId}
                      positionMs={playback.positionMs}
                      draftSeed={noteSeed}
                      onSeek={seekTo}
                    />
                  ) : null}
                  {panel === STUDY_PANELS.HISTORY ? (
                    <HistoryTab videoId={videoId} onPractise={practiseAgain} />
                  ) : null}
                  {panel === STUDY_PANELS.WORDS ? (
                    <WordsPanel
                      words={savedWords.words}
                      language={language}
                      isKept={savedWords.isKept}
                      onRemove={savedWords.removeById}
                      onSeek={(startMs) => {
                        controls.clearRange();
                        controls.jumpTo(startMs);
                      }}
                      onPlayRange={playRange}
                    />
                  ) : null}
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
