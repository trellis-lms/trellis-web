"use client";
import { cn } from "@/ui/lib/cn";
import { PaperScore } from "./PaperScore";
import { scoreTone } from "./scoreTone";

const VIEW_BOX = 100;
const CENTER = VIEW_BOX / 2;
const STROKE = 8;
const RADIUS = CENTER - STROKE / 2;

/** A paper's score inside a ring filled to its share, coloured like the score itself. */
export function ScoreRing({ score, maximum }: { score: number; maximum: number }) {
  const share = maximum > 0 ? Math.min(Math.max(score / maximum, 0), 1) : 0;
  return (
    <div className="relative mx-auto grid size-28 place-items-center">
      <svg
        aria-hidden
        viewBox={`0 0 ${VIEW_BOX} ${VIEW_BOX}`}
        className={cn("absolute inset-0 size-full -rotate-90", scoreTone(score, maximum))}
      >
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          className="stroke-border"
        />
        {share > 0 ? (
          <circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            fill="none"
            stroke="currentColor"
            strokeWidth={STROKE}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={`${share} 1`}
          />
        ) : null}
      </svg>
      <PaperScore score={score} maximum={maximum} className="relative text-3xl tracking-tight" />
    </div>
  );
}
