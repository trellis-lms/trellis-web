"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { gradeExercise } from "@/entities/learning/videoPractice/exerciseRegistry";
import type { SelfRating } from "@/entities/learning/videoStudy/videoStudy.constants";
import { Ear, Eye, Mic, Volume2 } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { ReadingText } from "../pronunciation/ReadingText";
import type { ExerciseProps } from "./exercise.types";
import { SelfRatingButtons } from "./SelfRatingButtons";

const PHASES = { READY: "ready", LISTEN: "listen", SPEAK: "speak", RATE: "rate" } as const;
type Phase = (typeof PHASES)[keyof typeof PHASES];
const PHASE_ICONS = {
  [PHASES.READY]: Ear,
  [PHASES.LISTEN]: Volume2,
  [PHASES.SPEAK]: Mic,
  [PHASES.RATE]: Eye,
} as const;
const TICK_MS = 100;
const PLAY_ONCE = 1;

/**
 * Listen, then a pause long enough to say the sentence, then compare with the text and rate it. It needs
 * no microphone, so it also works where recording does not.
 */
export default function ListenRepeatExercise({
  item,
  sentence,
  audio,
  onResult,
  isOneShot = false,
  showReadings = false,
}: ExerciseProps<"listenRepeat">) {
  const t = useTranslations("videoPractice.listenRepeat");
  const [phase, setPhase] = useState<Phase>(PHASES.READY);
  const [spokenMs, setSpokenMs] = useState(0);
  const [rating, setRating] = useState<SelfRating | null>(null);
  const timers = useRef<{ listen?: number; speak?: number }>({});

  function stopTimers() {
    window.clearTimeout(timers.current.listen);
    window.clearInterval(timers.current.speak);
  }
  // Timers are external: leaving the sentence must not start a pause for a card that is gone.
  useEffect(() => {
    const running = timers.current;
    return () => {
      window.clearTimeout(running.listen);
      window.clearInterval(running.speak);
    };
  }, []);

  function startPause() {
    const startedAt = Date.now();
    setSpokenMs(0);
    setPhase(PHASES.SPEAK);
    timers.current.speak = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      setSpokenMs(Math.min(elapsed, item.pauseMs));
      if (elapsed < item.pauseMs) return;
      window.clearInterval(timers.current.speak);
      setPhase(PHASES.RATE);
    }, TICK_MS);
  }

  function start() {
    stopTimers();
    setPhase(PHASES.LISTEN);
    audio.play(PLAY_ONCE);
    timers.current.listen = window.setTimeout(startPause, (sentence.endMs - sentence.startMs) / audio.rate);
  }

  function rate(value: SelfRating) {
    setRating(value);
    onResult(gradeExercise(item, { typed: [], selfRating: value }));
  }

  const isBusy = phase === PHASES.LISTEN || phase === PHASES.SPEAK;
  return (
    <div className="flex flex-col gap-4">
      <div
        className={cn(
          "flex min-h-44 flex-col items-center justify-center gap-3 rounded-card px-4 py-5 text-center transition-colors duration-fast ease-standard",
          phase === PHASES.SPEAK ? "bg-success-subtle" : "bg-surface-sunken",
        )}
      >
        <span aria-hidden className="grid size-11 place-items-center rounded-full bg-surface text-fg-brand">
          <Icon icon={PHASE_ICONS[phase]} size="md" />
        </span>
        <p role="status" className="text-sm font-medium text-fg">
          {t(`phases.${phase}`)}
        </p>
        {phase === PHASES.SPEAK ? (
          <div className="w-full max-w-56">
            <ProgressBar
              label={t("pause")}
              isLabelHidden
              variant="success"
              value={spokenMs}
              max={item.pauseMs}
            />
          </div>
        ) : null}
        {phase === PHASES.RATE ? (
          <ReadingText
            text={sentence.text}
            language={sentence.language}
            pronunciation={sentence.pronunciation}
            showReadings={showReadings}
            className="text-lg leading-snug font-semibold text-balance text-fg"
          />
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant={phase === PHASES.READY ? "primary" : "secondary"}
          label={phase === PHASES.READY ? t("start") : t("again")}
          icon={<Icon icon={Volume2} size="sm" />}
          isDisabled={isBusy}
          onClick={start}
        />
        {phase === PHASES.SPEAK ? (
          <Button
            variant="ghost"
            label={t("done")}
            onClick={() => {
              stopTimers();
              setPhase(PHASES.RATE);
            }}
          />
        ) : null}
      </div>
      {phase === PHASES.RATE ? (
        <SelfRatingButtons value={rating} isDisabled={isOneShot && rating !== null} onRate={rate} />
      ) : null}
    </div>
  );
}
