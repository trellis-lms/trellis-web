"use client";
import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { VIDEO_STEPS } from "@/entities/instructor/videoLessons/videoLessons.constants";
import { isSentenceDone, isStepDone } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoLessonDraft, VideoProgress } from "@/entities/instructor/videoLessons/videoLessons.types";
import type { useYouTubePlayer } from "@/features/learning/learner/video/hooks/useYouTubePlayer";
import { formatMs } from "@/features/learning/learner/video/shared/video.format";
import { useLatest } from "@/shared/hooks/useLatest";
import { ArrowRight, CircleCheck, Pause, Play, Volume2 } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import type { LessonAudio } from "./useLessonAudio";
import { ACTION_BAR_CLASS, MAIN_ACTION_CLASS, PANEL_CLASS } from "./videoLessonWork.constants";

type Props = {
  lesson: VideoLessonDraft;
  progress: VideoProgress | undefined;
  player: ReturnType<typeof useYouTubePlayer>;
  audio: LessonAudio;
  onWatched: (cueIndex: number) => void;
  /** Plays every key sentence in one go, from the first one not heard yet. */
  onStart: () => void;
  onNextStep: () => void;
};

/** The part of the video with every key sentence, in one go. A sentence is ticked while it is heard. */
export function WatchPanel({ lesson, progress, player, audio, onWatched, onStart, onNextStep }: Props) {
  const t = useTranslations("videoLessons.student");
  const { isPlaying, positionMs, isReady } = player.state;
  const isDone = isStepDone(VIDEO_STEPS.WATCH, lesson, progress);
  const nowPlaying = isPlaying
    ? lesson.keyCueIndexes.find((index) => {
        const cue = lesson.cues[index];
        return cue && positionMs >= cue.startMs && positionMs < cue.endMs;
      })
    : undefined;
  const isNew = nowPlaying !== undefined && !isSentenceDone(VIDEO_STEPS.WATCH, nowPlaying, progress);
  const onWatchedRef = useLatest(onWatched);
  // The player is an external system: where it is decides what has been heard.
  useEffect(() => {
    if (isNew && nowPlaying !== undefined) onWatchedRef.current(nowPlaying);
  }, [isNew, nowPlaying, onWatchedRef]);

  const first = lesson.cues[lesson.keyCueIndexes[0] ?? 0];
  const last = lesson.cues[lesson.keyCueIndexes.at(-1) ?? 0];

  return (
    <section className={cn(PANEL_CLASS, "flex flex-col")} aria-labelledby="lesson-watch">
      <header className="border-b border-border px-4 py-3">
        <h2 id="lesson-watch" className="font-semibold">
          {t("watch.title")}
        </h2>
        <p className="mt-1 text-sm text-fg-muted">
          {first && last
            ? t("watch.note", { from: formatMs(first.startMs), to: formatMs(last.endMs) })
            : null}
        </p>
      </header>
      <ol className="flex flex-col gap-1 p-2">
        {lesson.keyCueIndexes.map((index) => {
          const cue = lesson.cues[index];
          return cue ? (
            <li key={index}>
              <button
                type="button"
                onClick={() => {
                  audio.play(cue);
                  // The browser's voice has no position to follow, so asking for it counts as heard.
                  if (audio.isVideoLost) onWatched(index);
                }}
                className={cn(
                  "flex w-full items-start gap-3 rounded-control px-3 py-2.5 text-left transition-colors duration-fast",
                  index === nowPlaying ? "bg-info-subtle" : "hover:bg-surface-hover",
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-medium break-words" lang={lesson.language}>
                    {cue.text}
                  </span>
                  <span className="mt-0.5 block text-sm break-words text-fg-muted">
                    {lesson.translations[index]}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5 pt-1 font-mono text-xs text-fg-muted">
                  {isSentenceDone(VIDEO_STEPS.WATCH, index, progress) ? (
                    <>
                      <Icon icon={CircleCheck} size="xsm" color="success" />
                      <span className="sr-only">{t("watched")}</span>
                    </>
                  ) : (
                    <Icon icon={Volume2} size="xsm" />
                  )}
                  {formatMs(cue.startMs)}
                </span>
              </button>
            </li>
          ) : null;
        })}
      </ol>
      <div className={ACTION_BAR_CLASS}>
        {isDone ? (
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              variant="primary"
              className="flex-1 sm:min-w-56 sm:flex-none"
              icon={<Icon icon={ArrowRight} size="sm" />}
              label={t("nextStep")}
              onClick={onNextStep}
            />
            {audio.isVideoLost ? null : (
              <Button
                variant="secondary"
                icon={<Icon icon={Play} size="sm" />}
                label={t("watch.again")}
                onClick={onStart}
              />
            )}
          </div>
        ) : audio.isVideoLost ? (
          <p className="text-sm text-fg-muted">{t("watch.voiceNote")}</p>
        ) : isPlaying ? (
          <Button
            variant="secondary"
            className={MAIN_ACTION_CLASS}
            icon={<Icon icon={Pause} size="sm" />}
            label={t("watch.pause")}
            onClick={player.controls.pause}
          />
        ) : (
          <Button
            variant="primary"
            className={MAIN_ACTION_CLASS}
            isDisabled={!isReady}
            icon={<Icon icon={Play} size="sm" />}
            label={t(progress?.watchedCueIndexes.length ? "watch.resume" : "watch.start")}
            onClick={onStart}
          />
        )}
      </div>
    </section>
  );
}
