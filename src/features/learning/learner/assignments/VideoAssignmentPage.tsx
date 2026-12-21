"use client";
import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { LEARNING_ROUTES, VIDEO_START_PARAM } from "@/shared/constants/routes/learning.routes";
import { BookmarkCheck, BookmarkPlus, CircleCheck, FileText, Lock, Mic, Volume2 } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import {
  VIDEO_PROGRESS_ACTIONS as PA,
  VIDEO_STEPS,
  type VideoStep,
} from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  findVideoLesson,
  findQuiz,
  isAssignmentComplete,
  quizHandedIn,
  isStepDone,
  progressOf,
} from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoLesson, VideoProgress } from "@/entities/instructor/videoLessons/videoLessons.types";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { useYouTubePlayer } from "@/features/learning/learner/video/hooks/useYouTubePlayer";
import { PlayerFrame } from "@/features/learning/learner/video/components/PlayerFrame";
import { ExerciseView } from "@/features/learning/learner/practice/exercises/ExerciseView";
import { EXERCISE_KINDS } from "@/entities/learning/videoPractice/videoPractice.constants";
import { formatMs } from "@/features/learning/learner/video/shared/video.format";

const WORDS_TAB = "words";
type PanelTab = VideoStep | typeof WORDS_TAB;
const PLAY_ONCE = 1;
const NORMAL_RATE = 1;
const MS_PER_SECOND = 1000;

/** A video lesson the teacher gave: watch the key sentences, say them, write them, keep the words. */
export function VideoAssignmentPage({ assignmentId }: { assignmentId: string }) {
  const t = useTranslations("videoLessons.student"),
    tSteps = useTranslations("videoLessons.steps"),
    locale = useLocale() as Locale,
    preview = useOptionalInstructorPreview();
  const assignment = preview?.model.videoAssignments.find((item) => item.id === assignmentId);
  const lesson = assignment && preview ? findVideoLesson(preview.model, assignment.lessonId) : undefined;
  const learnerId = preview?.learnerIdentity.id ?? "";
  const cohort = preview?.model.teachingCohorts.find(
    (item) => assignment?.cohortIds.includes(item.id) && item.members.some((m) => m.id === learnerId),
  );
  const [tab, setTab] = useState<PanelTab | null>(null);
  const progress = preview && assignment ? progressOf(preview.model, assignment.id, learnerId) : undefined;
  const tabs: PanelTab[] = [...(assignment?.steps ?? []), WORDS_TAB];
  const active =
    tab && tabs.includes(tab)
      ? tab
      : (assignment?.steps.find((step) => lesson && progress && !isStepDone(step, lesson, progress)) ??
        WORDS_TAB);
  const player = useYouTubePlayer(cohort ? lesson?.videoId : undefined, t("playerLabel"), {
    hidesCaptions: active === VIDEO_STEPS.DICTATION,
  });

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
  if (!preview || !assignment || !lesson || !cohort || !progress)
    return (
      <EmptyState
        title={t("notFoundTitle")}
        description={t("notFoundNote")}
        actions={<Button variant="secondary" label={t("toAssignments")} href={LEARNING_ROUTES.assignments} />}
      />
    );

  const isOpen = Date.parse(preview.classNow) >= Date.parse(assignment.opensAt);
  const done = assignment.steps.filter((step) => isStepDone(step, lesson, progress)).length;
  const stepsComplete = isAssignmentComplete(assignment, lesson, progress);
  const quiz = findQuiz(preview.model, assignment);
  const quizDone = quizHandedIn(preview.model, assignment, learnerId);
  const complete = stepsComplete && quizDone;
  const record = (command: Parameters<typeof preview.recordVideoProgress>[0]) =>
    preview.recordVideoProgress(command);
  const play = (cue: TranscriptSegment) =>
    player.controls.playRange({ startMs: cue.startMs, endMs: cue.endMs, plays: PLAY_ONCE });

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="min-w-0">
        <p className="text-xs text-fg-muted">{[cohort.name, lesson.channel].filter(Boolean).join(" · ")}</p>
        <h1 className="mt-1 text-2xl font-semibold break-words">{lesson.title}</h1>
        <p className="mt-2 text-sm text-fg-muted">
          {t("due", { date: formatDateTime(assignment.dueAt, locale) })}
        </p>
        <ol
          className="mt-3 flex flex-wrap gap-2"
          aria-label={t("progress", { done, total: assignment.steps.length })}
        >
          {assignment.steps.map((step) => {
            const finished = isStepDone(step, lesson, progress);
            return (
              <li
                key={step}
                className={cn(
                  "flex items-center gap-1.5 rounded-control px-2 py-1 text-xs",
                  finished ? "bg-success-subtle" : "bg-surface-sunken text-fg-muted",
                )}
              >
                {finished ? <Icon icon={CircleCheck} size="sm" /> : null}
                {tSteps(`${step}.title`)}
              </li>
            );
          })}
          {quiz ? (
            <li
              className={cn(
                "flex items-center gap-1.5 rounded-control px-2 py-1 text-xs",
                quizDone ? "bg-success-subtle" : "bg-surface-sunken text-fg-muted",
              )}
            >
              {quizDone ? <Icon icon={CircleCheck} size="sm" /> : null}
              {t("quizChip")}
            </li>
          ) : null}
        </ol>
      </header>

      {complete ? (
        <p role="status" className="flex items-center gap-2 rounded-card bg-success-subtle px-4 py-3 text-sm">
          <Icon icon={CircleCheck} size="sm" />
          {t("completed")}
        </p>
      ) : null}

      {quiz && isOpen && !quizDone ? (
        <section
          className={cn(
            "flex min-w-0 flex-col gap-3 rounded-card border border-border p-4 sm:flex-row sm:items-center sm:justify-between",
            stepsComplete ? "bg-info-subtle" : "bg-surface",
          )}
        >
          <div className="flex min-w-0 items-start gap-3">
            <Icon icon={stepsComplete ? FileText : Lock} size="md" color="secondary" />
            <div className="min-w-0">
              <h2 className="font-semibold">{t("quizTitle")}</h2>
              <p className="mt-1 text-sm text-fg-muted">
                {stepsComplete
                  ? t("quizReady", { name: quiz.settings.name })
                  : t("quizLocked", { name: quiz.settings.name })}
              </p>
            </div>
          </div>
          {stepsComplete ? (
            <span className="shrink-0 self-start sm:self-center">
              <Button variant="primary" label={t("quizOpen")} href={LEARNING_ROUTES.assignment(quiz.id)} />
            </span>
          ) : null}
        </section>
      ) : null}

      {!isOpen ? (
        <EmptyState
          title={t("upcomingTitle")}
          description={t("upcomingNote", { date: formatDateTime(assignment.opensAt, locale) })}
        />
      ) : (
        <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
          <div className="min-w-0 lg:sticky lg:top-4">
            <PlayerFrame containerRef={player.containerRef} isReady={player.state.isReady} />
          </div>
          <section className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-4">
            <TabList
              value={active}
              onChange={(value) => setTab(tabs.find((item) => item === value) ?? null)}
              hasDivider
            >
              {tabs.map((item) => (
                <Tab
                  key={item}
                  value={item}
                  label={item === WORDS_TAB ? t("wordsTab") : tSteps(`${item}.title`)}
                />
              ))}
            </TabList>
            {active === VIDEO_STEPS.WATCH || active === VIDEO_STEPS.SHADOW ? (
              <SentenceList
                step={active}
                lesson={lesson}
                progress={progress}
                onPlay={(index, cue) => {
                  play(cue);
                  if (active === VIDEO_STEPS.WATCH) record({ assignmentId, kind: PA.WATCH, cueIndex: index });
                }}
                onShadowed={(index) => record({ assignmentId, kind: PA.SHADOW, cueIndex: index })}
              />
            ) : active === VIDEO_STEPS.DICTATION ? (
              <DictationStep
                lesson={lesson}
                progress={progress}
                onPlay={play}
                onChecked={(index, accuracy) =>
                  record({ assignmentId, kind: PA.DICTATE, cueIndex: index, accuracy })
                }
              />
            ) : (
              <WordList
                lesson={lesson}
                progress={progress}
                onToggle={(wordId) => record({ assignmentId, kind: PA.TOGGLE_WORD, wordId })}
              />
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function SentenceList({
  step,
  lesson,
  progress,
  onPlay,
  onShadowed,
}: {
  step: typeof VIDEO_STEPS.WATCH | typeof VIDEO_STEPS.SHADOW;
  lesson: VideoLesson;
  progress: VideoProgress | undefined;
  onPlay: (index: number, cue: TranscriptSegment) => void;
  onShadowed: (index: number) => void;
}) {
  const t = useTranslations("videoLessons.student");
  const isShadow = step === VIDEO_STEPS.SHADOW;
  const doneList = (isShadow ? progress?.shadowedCueIndexes : progress?.watchedCueIndexes) ?? [];
  return (
    <>
      <p className="text-sm text-fg-muted">{t(isShadow ? "shadowNote" : "watchNote")}</p>
      <ol className="flex flex-col divide-y divide-border">
        {lesson.keyCueIndexes.map((index) => {
          const cue = lesson.cues[index];
          if (!cue) return null;
          const finished = doneList.includes(index);
          return (
            <li key={index} className="flex min-w-0 flex-wrap items-center gap-3 py-3">
              <Button
                size="sm"
                variant="secondary"
                isIconOnly
                icon={<Icon icon={Volume2} size="sm" />}
                label={t("play")}
                onClick={() => onPlay(index, cue)}
              />
              <span className="min-w-0 flex-1">
                <span className="block text-sm break-words">{cue.text}</span>
                <span className="block font-mono text-xs text-fg-muted">{formatMs(cue.startMs)}</span>
              </span>
              {finished ? (
                <span className="flex items-center gap-1 text-xs text-fg-muted">
                  <Icon icon={CircleCheck} size="sm" />
                  {t(isShadow ? "shadowed" : "watched")}
                </span>
              ) : isShadow ? (
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Icon icon={Mic} size="sm" />}
                  label={t("markShadowed")}
                  onClick={() => onShadowed(index)}
                />
              ) : null}
            </li>
          );
        })}
      </ol>
    </>
  );
}

function DictationStep({
  lesson,
  progress,
  onPlay,
  onChecked,
}: {
  lesson: VideoLesson;
  progress: VideoProgress | undefined;
  onPlay: (cue: TranscriptSegment) => void;
  onChecked: (index: number, accuracy: number) => void;
}) {
  const t = useTranslations("videoLessons.student"),
    tDictation = useTranslations("videoStudy.dictation");
  const first = lesson.keyCueIndexes.findIndex((index) => progress?.dictation[String(index)] === undefined);
  const [position, setPosition] = useState(Math.max(0, first));
  const cueIndex = lesson.keyCueIndexes[position] ?? 0;
  const cue = lesson.cues[cueIndex];
  return (
    <>
      <ol className="flex flex-wrap gap-2" aria-label={t("dictationSentences")}>
        {lesson.keyCueIndexes.map((index, order) => {
          const best = progress?.dictation[String(index)];
          return (
            <li key={index}>
              <Button
                size="sm"
                variant={order === position ? "primary" : "secondary"}
                label={
                  best === undefined
                    ? t("sentence", { number: order + 1 })
                    : t("sentenceScore", { number: order + 1, score: best })
                }
                onClick={() => setPosition(order)}
              />
            </li>
          );
        })}
      </ol>
      {cue ? (
        <ExerciseView
          key={cueIndex}
          kind={EXERCISE_KINDS.DICTATION}
          sentence={{ ...cue, language: lesson.language }}
          audio={{ play: () => onPlay(cue), rate: NORMAL_RATE }}
          onResult={(result) => onChecked(cueIndex, result.score ?? 0)}
        />
      ) : null}
      {progress?.dictation[String(cueIndex)] !== undefined && position < lesson.keyCueIndexes.length - 1 ? (
        <div className="flex justify-end">
          <Button
            variant="secondary"
            label={tDictation("next")}
            onClick={() => setPosition((value) => value + 1)}
          />
        </div>
      ) : null}
    </>
  );
}

function WordList({
  lesson,
  progress,
  onToggle,
}: {
  lesson: VideoLesson;
  progress: VideoProgress | undefined;
  onToggle: (wordId: string) => void;
}) {
  const t = useTranslations("videoLessons.student");
  if (!lesson.vocabulary.length) return <p className="text-sm text-fg-muted">{t("noWords")}</p>;
  return (
    <>
      <p className="text-sm text-fg-muted">{t("wordsNote")}</p>
      <ul className="flex flex-col divide-y divide-border">
        {lesson.vocabulary.map((word) => {
          const saved = progress?.savedWordIds.includes(word.id) ?? false;
          return (
            <li key={word.id} className="flex min-w-0 items-start gap-3 py-3">
              <span className="min-w-0 flex-1">
                <span className="block text-sm">
                  <span className="font-semibold">{word.word}</span>
                  <span className="text-fg-muted"> · {word.meaning}</span>
                </span>
                <span className="mt-1 block text-xs break-words text-fg-muted">{word.sentence}</span>
              </span>
              <Button
                size="sm"
                variant={saved ? "secondary" : "ghost"}
                icon={<Icon icon={saved ? BookmarkCheck : BookmarkPlus} size="sm" />}
                label={t(saved ? "saved" : "save")}
                onClick={() => onToggle(word.id)}
              />
            </li>
          );
        })}
      </ul>
    </>
  );
}
