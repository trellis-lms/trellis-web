"use client";
import dynamic from "next/dynamic";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import type { Locale } from "@/i18n/routing";
import {
  QUIZ_STANDINGS as QUIZ,
  VIDEO_PROGRESS_ACTIONS as PA,
  VIDEO_STEPS,
  type VideoStep,
} from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  estimatedMinutes,
  findQuiz,
  assignedLesson,
  isAssignmentComplete,
  isSentenceDone,
  isStepDone,
  progressOf,
  quizRecord,
  finishedAt,
  sentencesDone,
} from "@/entities/instructor/videoLessons/videoLessons.selectors";
import { isFinishedLate } from "@/entities/learning/assessment/lateness.utils";
import type { VideoLesson } from "@/entities/instructor/videoLessons/videoLessons.types";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { PlayerFrame } from "@/features/learning/learner/video/components/PlayerFrame";
import { useYouTubePlayer } from "@/features/learning/learner/video/hooks/useYouTubePlayer";
import { LEARNING_ROUTES, VIDEO_START_PARAM } from "@/shared/constants/routes/learning.routes";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { formatDateTime } from "@/shared/lib/format";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { ArrowLeft } from "@/ui/icons/lucide";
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
function nextPosition(lesson: VideoLesson, isDone: (cueIndex: number) => boolean, from: number): number {
  const keys = lesson.keyCueIndexes;
  for (let offset = 1; offset <= keys.length; offset += 1) {
    const position = (from + offset) % keys.length;
    const cueIndex = keys[position];
    if (cueIndex !== undefined && !isDone(cueIndex)) return position;
  }
  return -1;
}

/** A video lesson the teacher gave: watch, say and write the key sentences, one thing at a time. */
export function VideoAssignmentPage({ assignmentId }: { assignmentId: string }) {
  const t = useTranslations("videoLessons.student"),
    tSteps = useTranslations("videoLessons.steps"),
    tErrors = useTranslations("videoLessons.errors"),
    locale = useLocale() as Locale,
    timeLeft = useTimeLeft(),
    showToast = useAppToast(),
    preview = useOptionalInstructorPreview();
  const assignment = preview?.model.videoAssignments.find((item) => item.id === assignmentId);
  const lesson = assignment && preview ? assignedLesson(preview.model, assignment) : undefined;
  const learnerId = preview?.learnerIdentity.id ?? "";
  const cohort = preview?.model.teachingCohorts.find(
    (item) => assignment?.cohortIds.includes(item.id) && item.members.some((m) => m.id === learnerId),
  );
  const [view, setView] = useState<OpenView | null>(null);
  const progress = preview && assignment ? progressOf(preview.model, assignment.id, learnerId) : undefined;
  const pendingStep =
    assignment && lesson ? assignment.steps.find((step) => !isStepDone(step, lesson, progress)) : undefined;
  const active: LessonTabId = view?.tab ?? pendingStep ?? RESULT_TAB;
  const player = useYouTubePlayer(cohort ? lesson?.videoId : undefined, t("playerLabel"), {
    hidesCaptions: active === VIDEO_STEPS.DICTATION,
  });
  const audio = useLessonAudio(player, lesson?.language ?? "");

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

  // Another student's lesson reads as missing, as the backend answers.
  if (!preview || !assignment || !lesson || !cohort)
    return (
      <EmptyState
        title={t("notFoundTitle")}
        description={t("notFoundNote")}
        actions={<Button variant="secondary" label={t("toAssignments")} href={LEARNING_ROUTES.assignments} />}
      />
    );

  const now = Date.parse(preview.classNow);
  const isOpen = now >= Date.parse(assignment.opensAt);
  const stepsComplete = isAssignmentComplete(assignment, lesson, progress);
  const quiz = findQuiz(preview.model, assignment);
  const quizWork = quizRecord(preview.model, assignment, learnerId, preview.classNow);
  const isQuizMissed = stepsComplete && quizWork.standing === QUIZ.MISSED;
  const isComplete =
    stepsComplete && (quizWork.standing === QUIZ.NONE || quizWork.standing === QUIZ.HANDED_IN);
  const isLate = isComplete && isFinishedLate(finishedAt(progress, quizWork), assignment.dueAt);
  const isOverdue = !isComplete && !isQuizMissed && now > Date.parse(assignment.dueAt);
  const total = lesson.keyCueIndexes.length;
  const savedIds = progress?.savedWordIds ?? [];

  const step: VideoStep = active === WORDS_TAB || active === RESULT_TAB ? VIDEO_STEPS.WATCH : active;
  const firstUndone = nextPosition(lesson, (index) => isSentenceDone(step, index, progress), total - 1);
  const position = view?.position ?? Math.max(0, firstUndone);
  const cueIndex = lesson.keyCueIndexes[position] ?? 0;
  const cue = lesson.cues[cueIndex];
  const isSentenceStep = active === VIDEO_STEPS.SHADOW || active === VIDEO_STEPS.DICTATION;
  const lastStep: LessonTabId = assignment.steps.at(-1) ?? RESULT_TAB;
  const wordsHere = lesson.vocabulary.filter((word) => word.sentence === cue?.text);

  const record = (command: Parameters<typeof preview.recordVideoProgress>[0]) => {
    const result = preview.recordVideoProgress(command);
    if (!result.ok) showToast({ body: tErrors("failure"), tone: TOAST_TONES.ERROR });
    return result.ok;
  };
  /** Goes on from a sentence just worked on: the next one left in the step, or whatever the lesson needs next. */
  const goOn = () => {
    const next = nextPosition(
      lesson,
      (index) => index === cueIndex || isSentenceDone(step, index, progress),
      position,
    );
    setView(next < 0 ? null : { tab: active, position: next });
  };
  /** Opening a sentence also plays it: the student picks a sentence to hear it. */
  const openSentence = (next: number) => {
    const picked = lesson.cues[lesson.keyCueIndexes[next] ?? -1];
    if (picked) audio.play(picked);
    setView({ tab: active, position: next });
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
  const toggleWord = (wordId: string) => record({ assignmentId, kind: PA.TOGGLE_WORD, wordId });

  const tabs = [
    ...assignment.steps.map((item) => ({
      id: item,
      label: tSteps(`${item}.title`),
      done: sentencesDone(item, lesson, progress),
      total,
    })),
    { id: WORDS_TAB as LessonTabId, label: t("wordsTab") },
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
                cohort.name,
                t("size", { count: total }),
                t("minutes", { minutes: estimatedMinutes(total, assignment.steps) }),
              ].join(" · ")}
            </p>
          </div>
          <p className="flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-fg-muted sm:text-sm">
            {isComplete ? <Badge variant="success" label={t("completedBadge")} /> : null}
            {isLate ? <Badge variant="warning" label={t("lateBadge")} /> : null}
            {isQuizMissed ? <Badge variant="error" label={t("quizMissedBadge")} /> : null}
            {isOverdue ? <Badge variant="error" label={t("overdueBadge")} /> : null}
            {isOverdue
              ? t("overdue", { date: formatDateTime(assignment.dueAt, locale) })
              : t("due", {
                  date: formatDateTime(assignment.dueAt, locale),
                  left: timeLeft(assignment.dueAt, preview.classNow),
                })}
          </p>
        </div>
      </header>

      {isOpen ? (
        <>
          <LessonStepBar tabs={tabs} active={active} onOpen={(tab) => setView({ tab })} />
          <div className="grid min-w-0 gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
            <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4">
              <div className="sticky top-0 z-sticky min-w-0 bg-canvas lg:static">
                {player.state.error ? (
                  <VideoLossNotice videoId={lesson.videoId} error={player.state.error} />
                ) : (
                  <div className="relative">
                    <PlayerFrame
                      containerRef={player.containerRef}
                      isReady={player.state.isReady}
                      className="rounded-card"
                    />
                    {/* YouTube's own button would start the whole film at 0:00, so the first press is ours. */}
                    {player.state.isReady && !hasPlayed ? (
                      <button
                        type="button"
                        aria-label={t("playVideo")}
                        className="absolute inset-0 cursor-pointer rounded-card"
                        onClick={() => (isSentenceStep && cue ? audio.play(cue) : playPart())}
                      />
                    ) : null}
                  </div>
                )}
              </div>
              {active === VIDEO_STEPS.WATCH ? (
                <LessonWords
                  className="order-last lg:order-none"
                  title={t("wordsAhead")}
                  words={lesson.vocabulary}
                  language={lesson.language}
                  savedIds={savedIds}
                  onToggle={toggleWord}
                  isSentenceHidden
                />
              ) : (
                <LessonSentenceList
                  step={isSentenceStep ? step : null}
                  lesson={lesson}
                  progress={progress}
                  position={isSentenceStep ? position : (view?.position ?? null)}
                  onOpen={openSentence}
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
                  record({ assignmentId, kind: PA.WATCH, cueIndex: index });
                }}
                onStart={playPart}
                onNextStep={() => setView(null)}
              />
            ) : active === VIDEO_STEPS.SHADOW && cue ? (
              <SpeakPanel
                key={cueIndex}
                lesson={lesson}
                progress={progress}
                cueIndex={cueIndex}
                cue={cue}
                position={position}
                recordingKey={`${assignmentId}:${cueIndex}`}
                audio={audio}
                onRate={(rating) => {
                  if (record({ assignmentId, kind: PA.SHADOW, cueIndex, rating })) goOn();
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
                onWritten={(typed) => {
                  setView({ tab: VIDEO_STEPS.DICTATION, position });
                  record({ assignmentId, kind: PA.DICTATE, cueIndex, typed });
                }}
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
                onRedo={(next) => setView({ tab: lastStep, position: next })}
                onToggleWord={toggleWord}
                onOpenWords={() => setView({ tab: WORDS_TAB })}
              />
            )}
          </div>
        </>
      ) : (
        <div className="grid min-w-0 gap-4 lg:grid-cols-2 lg:items-start">
          <section className={`${PANEL_CLASS} p-4`}>
            <EmptyState
              title={t("upcomingTitle")}
              description={t("upcomingNote", {
                date: formatDateTime(assignment.opensAt, locale),
                left: timeLeft(assignment.opensAt, preview.classNow),
              })}
            />
          </section>
          <LessonWords
            title={t("wordsAhead")}
            words={lesson.vocabulary}
            language={lesson.language}
            savedIds={savedIds}
          />
        </div>
      )}
    </div>
  );
}
