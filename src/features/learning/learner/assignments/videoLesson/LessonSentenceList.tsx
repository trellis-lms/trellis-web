"use client";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Icon } from "@astryxdesign/core/Icon";
import { VIDEO_STEPS, type VideoStep } from "@/entities/instructor/videoLessons/videoLessons.constants";
import { isSentenceDone } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoLesson, VideoProgress } from "@/entities/instructor/videoLessons/videoLessons.types";
import { SELF_RATINGS } from "@/entities/learning/videoStudy/videoStudy.constants";
import { formatMs } from "@/features/learning/learner/video/shared/video.format";
import { CircleCheck } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { PANEL_CLASS } from "./videoLessonWork.constants";

const RATING_BADGES = {
  [SELF_RATINGS.HARD]: "error",
  [SELF_RATINGS.OK]: "warning",
  [SELF_RATINGS.GOOD]: "success",
} as const;

type Props = {
  /** The step being worked on, or null once all are done: then a row shows every result. */
  step: VideoStep | null;
  lesson: VideoLesson;
  progress: VideoProgress | undefined;
  /** Position in the key sentences, or null when no single sentence is open. */
  position: number | null;
  onOpen: (position: number) => void;
};

/** Every sentence of the step with how it went: rows beside the exercise, numbers on a phone. */
export function LessonSentenceList({ step, lesson, progress, position, onOpen }: Props) {
  const t = useTranslations("videoLessons.student"),
    tRatings = useTranslations("videoStudy.shadowing.ratings");

  const resultOf = (cueIndex: number) => {
    const spoken = progress?.spoken[String(cueIndex)];
    const written = progress?.written[String(cueIndex)];
    const showsSpoken = spoken !== undefined && (step === null || step === VIDEO_STEPS.SHADOW);
    const showsWritten = written !== undefined && (step === null || step === VIDEO_STEPS.DICTATION);
    if (showsSpoken || showsWritten)
      return (
        <span className="flex items-center gap-3">
          {showsSpoken ? (
            <Badge variant={RATING_BADGES[spoken.rating]} label={tRatings(spoken.rating)} />
          ) : null}
          {showsWritten ? (
            <span className="w-10 text-right text-xs font-semibold tabular-nums">{written.best}%</span>
          ) : null}
        </span>
      );
    if (step === VIDEO_STEPS.WATCH && isSentenceDone(step, cueIndex, progress))
      return (
        <span>
          <Icon icon={CircleCheck} size="sm" color="success" />
          <span className="sr-only">{t("watched")}</span>
        </span>
      );
    return null;
  };

  return (
    <section aria-label={t("sentences")} className="min-w-0">
      <ol className="flex flex-wrap gap-2 lg:hidden">
        {lesson.keyCueIndexes.map((cueIndex, order) => (
          <li key={cueIndex}>
            <button
              type="button"
              aria-label={t("openSentence", { number: order + 1 })}
              aria-current={order === position ? "true" : undefined}
              onClick={() => onOpen(order)}
              className={cn(
                "grid size-11 place-items-center rounded-control border text-sm font-medium tabular-nums",
                order === position
                  ? "border-brand bg-info-subtle text-fg-brand"
                  : step === null || isSentenceDone(step, cueIndex, progress)
                    ? "border-transparent bg-success-subtle"
                    : "border-border bg-surface text-fg-muted",
              )}
            >
              {order + 1}
            </button>
          </li>
        ))}
      </ol>
      <ol className={cn(PANEL_CLASS, "hidden divide-y divide-border overflow-hidden lg:block")}>
        {lesson.keyCueIndexes.map((cueIndex, order) => {
          const cue = lesson.cues[cueIndex];
          // Until a sentence is written down, showing it would give the answer away.
          const isHidden =
            step === VIDEO_STEPS.DICTATION && progress?.written[String(cueIndex)] === undefined;
          return cue ? (
            <li key={cueIndex}>
              <button
                type="button"
                aria-current={order === position ? "true" : undefined}
                onClick={() => onOpen(order)}
                className={cn(
                  "grid w-full grid-cols-[1.5rem_3rem_minmax(0,1fr)_auto] items-center gap-2 px-4 py-2.5 text-left text-sm transition-colors duration-fast",
                  order === position ? "bg-info-subtle font-medium" : "hover:bg-surface-hover",
                )}
              >
                <span className="text-fg-muted tabular-nums">{order + 1}</span>
                <span className="font-mono text-xs text-fg-muted">{formatMs(cue.startMs)}</span>
                <span className={cn("truncate", isHidden && "text-fg-muted")}>
                  {isHidden ? t("hiddenSentence") : cue.text}
                </span>
                {resultOf(cueIndex)}
              </button>
            </li>
          ) : null;
        })}
      </ol>
    </section>
  );
}
