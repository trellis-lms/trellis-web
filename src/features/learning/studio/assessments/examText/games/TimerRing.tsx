"use client";

import { useRef, type ReactNode } from "react";
import { cn } from "@/ui/lib/cn";
import { useDrainAnimation } from "./useDrainAnimation";

const SIZE = 120;
const STROKE = 10;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const offsetFor = (share: number): Keyframe => ({ strokeDashoffset: CIRCUMFERENCE * (1 - share) });

/** A running countdown: the ring then drains every frame instead of following `value`. */
export type RingDrain = { endAt: number; totalMs: number; isRunning: boolean };

/** A ring that shows `value` of `max`, or drains smoothly with `drain`; the centre shows the children. */
export function TimerRing({
  value,
  max,
  tone,
  children,
  className,
  track = "stroke-border",
  drain,
}: {
  value: number;
  max: number;
  /** A text colour utility: the ring is drawn in currentColor. */
  tone: string;
  children: ReactNode;
  className?: string;
  /** A stroke colour utility for the empty part of the ring. */
  track?: string;
  drain?: RingDrain;
}) {
  const arc = useRef<SVGCircleElement>(null);
  useDrainAnimation(arc, {
    endAt: drain?.endAt ?? 0,
    totalMs: drain?.totalMs ?? 0,
    // Without a drain the hook stays idle and the static offset below draws the ring.
    isRunning: Boolean(drain?.isRunning),
    frame: offsetFor,
  });
  const share = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  return (
    <span className={cn("relative inline-flex size-32 shrink-0 items-center justify-center", className)}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 size-full -rotate-90" aria-hidden>
        <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" strokeWidth={STROKE} className={track} />
        <circle
          ref={drain ? arc : undefined}
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - share)}
          stroke="currentColor"
          className={cn(!drain && "transition-[stroke-dashoffset] duration-slow ease-standard", tone)}
        />
      </svg>
      <span className="relative flex flex-col items-center">{children}</span>
    </span>
  );
}
