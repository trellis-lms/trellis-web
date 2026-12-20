"use client";

import { useRef } from "react";
import { cn } from "@/ui/lib/cn";
import { useDrainAnimation } from "@/features/learning/shared/games/useDrainAnimation";

const scaleTo = (share: number): Keyframe => ({ transform: `scaleX(${share})` });

/** A time bar that empties smoothly until `endAt`; stopped, it shows empty. */
export function DrainBar({
  endAt,
  totalMs,
  isRunning,
  tone,
  label,
}: {
  endAt: number;
  totalMs: number;
  isRunning: boolean;
  /** A background colour utility for the remaining time. */
  tone: string;
  label: string;
}) {
  const fill = useRef<HTMLSpanElement>(null);
  useDrainAnimation(fill, { endAt, totalMs, isRunning, frame: scaleTo });
  return (
    <span
      role="timer"
      aria-label={label}
      className="block h-3 w-full overflow-hidden rounded-control bg-border"
    >
      <span
        ref={fill}
        className={cn("block h-full w-full origin-left transition-colors duration-normal", tone)}
      />
    </span>
  );
}
