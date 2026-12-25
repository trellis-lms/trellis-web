"use client";
import { useRef } from "react";
import { useTranslations } from "next-intl";
import { LIVE_TIMING as T } from "@/entities/liveChallenge/liveChallenge.constants";
import type { LiveHostRoom, LivePlayerRoom } from "@/entities/liveChallenge/liveChallenge.types";
import { useDrainAnimation } from "@/features/learning/shared/games/useDrainAnimation";
import { cn } from "@/ui/lib/cn";
import { secondsLeft } from "./liveLook";

const frame = (share: number): Keyframe => ({ transform: `scaleX(${share})` });

/** How long until the game moves on by itself, or that the teacher holds it. */
export function LiveNextBar({
  room,
  now,
  isLarge = false,
}: {
  room: LiveHostRoom | LivePlayerRoom;
  now: number;
  isLarge?: boolean;
}) {
  const t = useTranslations("liveChallenge.board");
  const fill = useRef<HTMLSpanElement>(null);
  const { nextAt } = room,
    isLast = room.position + 1 >= room.questionCount;
  useDrainAnimation(fill, {
    endAt: nextAt ?? 0,
    totalMs: T.REVEAL_ANSWERS_MS + T.REVEAL_BOARD_MS,
    isRunning: nextAt !== null,
    frame,
  });
  return (
    <div className="mx-auto w-full max-w-md space-y-2 text-center">
      <p className={cn("text-fg-muted tabular-nums", isLarge ? "text-xl" : "text-sm")}>
        {nextAt === null
          ? t("paused")
          : t(isLast ? "finalIn" : "nextIn", { seconds: secondsLeft(nextAt, now) })}
      </p>
      <span aria-hidden="true" className="block h-1.5 overflow-hidden rounded-control bg-surface-sunken">
        <span ref={fill} className="block h-full origin-left bg-brand" />
      </span>
    </div>
  );
}
