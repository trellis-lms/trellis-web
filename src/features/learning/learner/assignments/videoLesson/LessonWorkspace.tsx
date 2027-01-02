"use client";
import { AREA_SWITCHES } from "@/shared/lib/featureFlags";
import { useLatest } from "@/shared/hooks/useLatest";
import { useIsAreaOpen } from "@/entities/appConfig/appConfig.queries";
import dynamic from "next/dynamic";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import type { Locale } from "@/i18n/routing";
import { VIDEO_STEPS, type VideoStep } from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  estimatedMinutes,
  isSentenceDone,
  isStepDone,
  sentencesDone,
} from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoLessonDraft, VideoProgress } from "@/entities/instructor/videoLessons/videoLessons.types";
import type { SelfRating } from "@/entities/learning/videoStudy/videoStudy.constants";
import type { CheckAnswer, ExerciseResult } from "@/entities/learning/videoPractice/videoPractice.types";
import { PlayerTransport } from "@/features/learning/learner/video/components/PlayerTransport";
import { PlayerFrame } from "@/features/learning/learner/video/components/PlayerFrame";
import { useYouTubePlayer } from "@/features/learning/learner/video/hooks/useYouTubePlayer";
import { LEARNING_ROUTES, VIDEO_START_PARAM } from "@/shared/constants/routes/learning.routes";
import { formatDateTime } from "@/shared/lib/format";
import { ArrowLeft } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { useTimeLeft } from "@/features/learning/shared/content/useTimeLeft";
import { LessonFinished } from "./LessonFinished";
import { LessonSentenceList } from "./LessonSentenceList";
import { LessonStepBar } from "./LessonStepBar";
import { LessonWords } from "./LessonWords";
import { useLessonAudio } from "./useLessonAudio";
import { VideoLossNotice } from "./VideoLossNotice";
import { PANEL_CLASS, PLAY_ONCE } from "./videoLessonWork.constants";
import { WatchPanel } from "./WatchPanel";
import { TrailName } from "@/shared/navigation/TrailName";

const PanelSkeleton = () => <Skeleton className="h-80 w-full rounded-card" />;
// The later steps load when the student reaches them; the video and the first step come first.
const SpeakPanel = dynamic(() => import("./SpeakPanel").then((module) => module.SpeakPanel), {
  loading: PanelSkeleton,
});
const WritePanel = dynamic(() => import("./WritePanel").then((module) => module.WritePanel), {
  loading: PanelSkeleton,
});

const WORDS_TAB = "words";
const RESULT_TAB = "result";
type LessonTabId = VideoStep | typeof WORDS_TAB | typeof RESULT_TAB;
/** What the student opened. Null follows the work: the first step that is not done, then the result. */
type OpenView = { tab: LessonTabId; position?: number };
const MS_PER_SECOND = 1000;

/** The next sentence of the step still to do after `from`, going round to the start; -1 when none is left. */
function nextPosition(lesson: VideoLessonDraft, isDone: (cueIndex: number) => boolean, from: number): number {
  const keys = lesson.keyCueIndexes;
  for (let offset = 1; offset <= keys.length; offset += 1) {
    const position = (from + offset) % keys.length;
    const cueIndex = keys[position];
    if (cueIndex !== undefined && !isDone(cueIndex)) return position;
  }
  return -1;
}

type Props = {
  /** A stable name for this student's work, for the recordings kept in the browser. */
  id: string;
  lesson: VideoLessonDraft;
  className: string;
  /** Known before the lesson opens, when its sentences are not. */
  keySentenceCount: number;
  steps: readonly VideoStep[];
  opensAt: string;
  dueAt: string;
  now: string;
  isOpen: boolean;
  progress: VideoProgress | undefined;
  outcome: { isStepsComplete: boolean; isComplete: boolean; isLate: boolean; isQuizMissed: boolean };
  /** The exam the lesson ends with, or undefined when there is none. */
  quiz: { id: string; name: string } | undefined;
  /** Something the student has to know about the work, above the steps. */
  notice?: ReactNode;
  onWatched: (cueIndex: number) => void;
  /** Answers whether the rating was taken, so the student may go on. */
  onRated: (cueIndex: number, rating: SelfRating) => boolean;
  /** Marks what was written for one sentence. */
  checkWritten: (cueIndex: number) => CheckAnswer;
  onWritten?: (cueIndex: number, result: ExerciseResult) => void;
  onToggleWord: (wordId: string) => void;
};

/** A video lesson the teacher gave: watch, say and write the key sentences, one thing at a time. */
export function LessonWorkspace({
  id,
  lesson,
  className,
  keySentenceCount: total,
  steps,
  opensAt,
  dueAt,
  now,
  isOpen,
  progress,
  outcome,
  quiz,
  notice,
  onWatched,
  onRated,
  checkWritten,
  onWritten,
  onToggleWord,
}: Props) {
  const toggleWord = useIsAreaOpen(AREA_SWITCHES.MY_LEARNING) ? onToggleWord : undefined;
  const t = useTranslations("videoLessons.student"),
    tSteps = useTranslations("videoLessons.steps"),
    locale = useLocale() as Locale,
    timeLeft = useTimeLeft();
  const { isStepsComplete: stepsComplete, isComplete, isLate, isQuizMissed } = outcome;
  const [view, setView] = useState<OpenView | null>(null);
  /** The sentence whose dictation on screen has been marked. */
  const [markedCue, setMarkedCue] = useState<number | null>(null);
  /** Opening anything starts its exercise afresh. */
  const open = (next: OpenView | null) => {
    setMarkedCue(null);
    setView(next);
  };
  const pendingStep = steps.find((step) => !isStepDone(step, lesson, progress));
  const active: LessonTabId = view?.tab ?? pendingStep ?? RESULT_TAB;
  const player = useYouTubePlayer(isOpen ? lesson.videoId : undefined, t("playerLabel"), {
    hidesCaptions: active === VIDEO_STEPS.DICTATION,
    plainOnPhone: true,
  });
  const audio = useLessonAudio(player, lesson.language);

  // "Watch in the video" in a review session links here with the second the sentence starts at. The
  // player is an external system, so the seek happens once, when it reports ready. The address is read
  // directly because useSearchParams would force a Suspense boundary around the whole page.
  const startApplied = useRef(false);
  const { isReady } = player.state;
  const { seekToMs } = player.controls;
  useEffect(() => {
    if (!isReady || startApplied.current) return;
    startApplied.current = true;
    const seconds = Number(new URLSearchParams(window.location.search).get(VIDEO_START_PARAM));
    if (Number.isFinite(seconds) && seconds > 0) seekToMs(seconds * MS_PER_SECOND);
  }, [isReady, seekToMs]);

  const isOverdue = !isComplete && !isQuizMissed && Date.parse(now) > Date.parse(dueAt);
  const savedIds = progress?.savedWordIds ?? [];
  const hasWords = lesson.vocabulary.length > 0;

  const step: VideoStep = active === WORDS_TAB || active === RESULT_TAB ? VIDEO_STEPS.WATCH : active;
  const firstUndone = nextPosition(lesson, (index) => isSentenceDone(step, index, progress), total - 1);
  const position = view?.position ?? Math.max(0, firstUndone);
  const cueIndex = lesson.keyCueIndexes[position] ?? 0;
  const cue = lesson.cues[cueIndex];
  const isSentenceStep = active === VIDEO_STEPS.SHADOW || active === VIDEO_STEPS.DICTATION;
  const lastStep: LessonTabId = steps.at(-1) ?? RESULT_TAB;
  const wordsHere = lesson.vocabulary.filter((word) => word.sentence === cue?.text);

  /** Goes on from a sentence just worked on: the next one left in the step, or whatever the lesson needs next. */
  const goOn = () => {
    const next = nextPosition(
      lesson,
      (index) => index === cueIndex || isSentenceDone(step, index, progress),
      position,
    );
    open(next < 0 ? null : { tab: active, position: next });
  };
  /** Opening a sentence also plays it: the student picks a sentence to hear it. */
  const openSentence = (next: number) => {
    const picked = lesson.cues[lesson.keyCueIndexes[next] ?? -1];
    if (picked) audio.play(picked);
    open({ tab: active, position: next });
  };
  /** The part of the video with every key sentence, from the first one not heard yet. */
  const playPart = () => {
    const pending = lesson.keyCueIndexes.find((index) => !isSentenceDone(VIDEO_STEPS.WATCH, index, progress));
    const from = lesson.cues[pending ?? lesson.keyCueIndexes[0] ?? -1];
    const last = lesson.cues[lesson.keyCueIndexes.at(-1) ?? -1];
    if (from && last)
      player.controls.playRange({ startMs: from.startMs, endMs: last.endMs, plays: PLAY_ONCE });
  };
  const hasPlayed = player.state.isPlaying || player.state.watchedMs > 0;
  // On a phone nothing lies over the player, so a first press on YouTube's own button starts the film
  // at 0:00 and is sent on to the lesson's part.
  const isFromTheStart =
    player.phone !== undefined &&
    player.state.isPlaying &&
    player.state.watchedMs === 0 &&
    player.state.range === undefined &&
    player.state.positionMs < MS_PER_SECOND;
  const startRef = useLatest(() => (isSentenceStep && cue ? audio.play(cue) : playPart()));
  // The player is an external system.
  useEffect(() => {
    if (isFromTheStart) startRef.current();
  }, [isFromTheStart, startRef]);

  const tabs = [
    ...steps.map((item) => ({
      id: item,
      label: tSteps(`${item}.title`),
      done: sentencesDone(item, lesson, progress),
      total,
    })),
    ...(hasWords ? [{ id: WORDS_TAB as LessonTabId, label: t("wordsTab") }] : []),
    ...(stepsComplete ? [{ id: RESULT_TAB as LessonTabId, label: t("resultTab") }] : []),
  ];

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <header className="flex min-w-0 items-start gap-1 sm:gap-2">
        <Button
          variant="ghost"
          size="sm"
          isIconOnly
          className="-ml-2 shrink-0"
          icon={<Icon icon={ArrowLeft} size="sm" />}
          label={t("toAssignments")}
          href={LEARNING_ROUTES.assignments}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
          <div className="min-w-0">
            <TrailName name={lesson.title} />
            <h1 className="line-clamp-2 text-lg leading-snug font-semibold break-words sm:text-2xl">
              {lesson.title}
            </h1>
            <p className="mt-0.5 text-xs text-fg-muted sm:text-sm">
              {[
                className,
                t("size", { count: total }),
                t("minutes", { minutes: estimatedMinutes(total, steps) }),
                ...(quiz ? [t("quizAtEnd", { name: quiz.name })] : []),
              ].join(" · ")}
            </p>
          </div>
          <p className="flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-fg-muted sm:text-sm">
            {isComplete ? <Badge variant="success" label={t("completedBadge")} /> : null}
            {isLate ? <Badge variant="warning" label={t("lateBadge")} /> : null}
            {isQuizMissed ? <Badge variant="error" label={t("quizMissedBadge")} /> : null}
            {isOverdue ? <Badge variant="error" label={t("overdueBadge")} /> : null}
            {isOverdue
              ? t("overdue", { date: formatDateTime(dueAt, locale) })
              : t("due", {
                  date: formatDateTime(dueAt, locale),
                  left: timeLeft(dueAt, now),
                })}
          </p>
        </div>
      </header>

      {notice}
      {isOpen ? (
        <>
          <LessonStepBar tabs={tabs} active={active} onOpen={(tab) => open({ tab })} />
          <div className="grid min-w-0 gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
            <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4">
              <div className="sticky top-0 z-sticky min-w-0 bg-canvas lg:static">
                {player.state.error ? (
                  <VideoLossNotice videoId={lesson.videoId} error={player.state.error} />
                ) : (
                  <PlayerFrame
                    containerRef={player.containerRef}
                    isReady={player.state.isReady}
                    // The film's own start is 0:00: the first press goes to the lesson's part.
                    poster={player.poster && { ...player.poster, play: () => startRef.current() }}
                    className="min-h-50 rounded-card"
                  />
                )}
                {player.phone && !player.state.error ? (
                  <div className="pt-2">
                    <PlayerTransport
                      state={player.state}
                      phone={player.phone}
                      onToggle={() => {
                        if (hasPlayed) player.controls.toggle();
                        else startRef.current();
                      }}
                      onRate={player.controls.setRate}
                      onSeek={(atMs) => {
                        player.controls.clearRange();
                        player.controls.jumpTo(atMs);
                      }}
                    />
                  </div>
                ) : null}
              </div>
              {active === VIDEO_STEPS.WATCH ? (
                hasWords ? (
                  <LessonWords
                    className="order-last lg:order-none"
                    title={t("wordsAhead")}
                    words={lesson.vocabulary}
                    language={lesson.language}
                    savedIds={savedIds}
                    onToggle={toggleWord}
                    isSentenceHidden
                  />
                ) : null
              ) : (
                <LessonSentenceList
                  step={isSentenceStep ? step : null}
                  lesson={lesson}
                  progress={progress}
                  position={isSentenceStep ? position : (view?.position ?? null)}
                  onOpen={openSentence}
                  dictating={active === VIDEO_STEPS.DICTATION && markedCue !== cueIndex ? cueIndex : null}
                />
              )}
            </div>
            {active === VIDEO_STEPS.WATCH ? (
              <WatchPanel
                lesson={lesson}
                progress={progress}
                player={player}
                audio={audio}
                onWatched={(index) => {
                  // Stay here when the last one is heard, so the student sees the step close.
                  setView({ tab: VIDEO_STEPS.WATCH });
                  onWatched(index);
                }}
                onStart={playPart}
                onNextStep={() => open(null)}
              />
            ) : active === VIDEO_STEPS.SHADOW && cue ? (
              <SpeakPanel
                key={cueIndex}
                lesson={lesson}
                progress={progress}
                cueIndex={cueIndex}
                cue={cue}
                position={position}
                recordingKey={`${id}:${cueIndex}`}
                audio={audio}
                onRate={(rating) => {
                  if (onRated(cueIndex, rating)) goOn();
                }}
              >
                {wordsHere.length ? (
                  <LessonWords
                    className="rounded-none border-x-0 border-b-0"
                    title={t("wordsHere")}
                    words={wordsHere}
                    language={lesson.language}
                    savedIds={savedIds}
                    onToggle={toggleWord}
                    isSentenceHidden
                  />
                ) : null}
              </SpeakPanel>
            ) : active === VIDEO_STEPS.DICTATION && cue ? (
              <WritePanel
                key={cueIndex}
                lesson={lesson}
                cueIndex={cueIndex}
                cue={cue}
                position={position}
                audio={audio}
                isMarked={markedCue === cueIndex}
                onMarked={(isMarked) => setMarkedCue(isMarked ? cueIndex : null)}
                check={(answer, request) => {
                  // Stays on this sentence: the progress that comes back would move on by itself.
                  setView({ tab: VIDEO_STEPS.DICTATION, position });
                  return checkWritten(cueIndex)(answer, request);
                }}
                onWritten={onWritten && ((result) => onWritten(cueIndex, result))}
                onNext={goOn}
              />
            ) : active === WORDS_TAB ? (
              <LessonWords
                title={t("wordsNote")}
                words={lesson.vocabulary}
                language={lesson.language}
                savedIds={savedIds}
                onToggle={toggleWord}
              />
            ) : (
              <LessonFinished
                lesson={lesson}
                progress={progress}
                quiz={isComplete ? undefined : quiz}
                isQuizMissed={isQuizMissed}
                onRedo={(next) => open({ tab: lastStep, position: next })}
                onToggleWord={toggleWord}
                onOpenWords={() => open({ tab: WORDS_TAB })}
              />
            )}
          </div>
        </>
      ) : (
        <div className={cn("grid min-w-0 gap-4 lg:items-start", hasWords && "lg:grid-cols-2")}>
          <section className={`${PANEL_CLASS} p-4`}>
            <EmptyState
              title={t("upcomingTitle")}
              description={t(hasWords ? "upcomingWithWords" : "upcomingNote", {
                date: formatDateTime(opensAt, locale),
                left: timeLeft(opensAt, now),
              })}
            />
          </section>
          {hasWords ? (
            <LessonWords
              title={t("wordsAhead")}
              words={lesson.vocabulary}
              language={lesson.language}
              savedIds={savedIds}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
