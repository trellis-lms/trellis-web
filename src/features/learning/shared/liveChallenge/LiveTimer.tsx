"use client";
import { useTranslations } from "next-intl";
import type { LiveQuestion } from "@/entities/liveChallenge/liveChallenge.types";
import { TimerRing } from "@/features/learning/shared/games/TimerRing";
import { cn } from "@/ui/lib/cn";
import { LIVE_HURRY_SECONDS, secondsLeft, TIMER_TONES } from "./liveLook";

/** The ring drains on its own; the number turns red and is read out for the last seconds. */
export function LiveTimer({
  question,
  now,
  isRunning,
  className,
  numberClassName = "text-3xl",
}: {
  question: LiveQuestion;
  now: number;
  isRunning: boolean;
  className?: string;
  numberClassName?: string;
}) {
  const t = useTranslations("liveChallenge.question");
  const totalMs = question.closesAt - question.opensAt;
  const left = isRunning ? secondsLeft(question.closesAt, now) : 0;
  const isHurry = left <= LIVE_HURRY_SECONDS;
  return (
    <TimerRing
      value={left}
      max={totalMs}
      tone={isHurry ? TIMER_TONES.HURRY : TIMER_TONES.CALM}
      className={className}
      drain={{ endAt: question.closesAt, totalMs, isRunning }}
    >
      <span
        role="timer"
        aria-label={t("timeLeft")}
        className={cn("font-semibold tabular-nums", numberClassName)}
      >
        {left}
      </span>
    </TimerRing>
  );
}
