"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/ui/lib/cn";
import { formatMs } from "../shared/video.format";
import { LEVEL_THRESHOLDS } from "./capture.constants";
import type { LiveListening, TimeSpan } from "./useTabTranscription";

/** Bar heights from the outside in, so the meter reads as a small waveform. */
const BAR_HEIGHTS = ["h-1.5", "h-2.5", "h-3.5", "h-2.5", "h-1.5"] as const;
const DOT_DELAYS = ["stagger-0", "stagger-1", "stagger-2"] as const;

/** Five bars that light with the tab's loudness: the visible proof that the page hears the video. */
export function LevelMeter({ level, className }: { level: number; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("inline-flex h-4 items-center gap-0.5", className)}>
      {BAR_HEIGHTS.map((height, index) => (
        <span
          key={index}
          className={cn(
            "w-1 rounded-full transition-colors duration-fast ease-standard",
            height,
            level > (LEVEL_THRESHOLDS[index] ?? 1) ? "bg-danger" : "bg-border-strong",
          )}
        />
      ))}
    </span>
  );
}

/** Three dots that bounce in turn while Whisper writes. */
export function TypingDots({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn("inline-flex items-center gap-1", className)}>
      {DOT_DELAYS.map((delay) => (
        <span key={delay} className={cn("size-1.5 animate-typing-dot rounded-full bg-fg-brand", delay)} />
      ))}
    </span>
  );
}

type LiveRowsProps = {
  pending: readonly TimeSpan[];
  live: LiveListening;
};

/**
 * Rows after the last written sentence: parts Whisper is writing, then the part being heard. Shaped
 * like transcript rows, so the learner sees where the next sentences will appear.
 */
export function LiveRows({ pending, live }: LiveRowsProps) {
  const t = useTranslations("videoStudy.capture");
  const rowClasses = "grid grid-cols-[3rem_minmax(0,1fr)] items-center gap-3 rounded-card px-3 py-3";
  return (
    <>
      {[...pending]
        .sort((left, right) => left.startMs - right.startMs)
        .map((span) => (
          <li key={span.startMs} className={cn(rowClasses, "animate-fade-in bg-info-subtle")}>
            <span className="font-mono text-xs text-fg-brand">{formatMs(span.startMs)}</span>
            <span className="flex items-center gap-3 text-sm text-fg-muted">
              <TypingDots />
              {t("writing", { from: formatMs(span.startMs), to: formatMs(span.endMs) })}
            </span>
          </li>
        ))}
      {live.heard ? (
        <li className={cn(rowClasses, "animate-fade-in border border-dashed border-border")}>
          <span className="font-mono text-xs text-fg-subtle">{formatMs(live.heard.startMs)}</span>
          <span className="flex items-center gap-3 text-sm text-fg-muted">
            <LevelMeter level={live.level} />
            {t("hearing", {
              seconds: Math.max(0, Math.round((live.heard.endMs - live.heard.startMs) / 1000)),
            })}
          </span>
        </li>
      ) : null}
    </>
  );
}
