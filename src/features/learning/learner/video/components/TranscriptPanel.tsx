"use client";

import { useEffect, useRef, useState, type ReactNode, type UIEvent } from "react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  VIDEO_STUDY_LIMITS,
  type SubtitleVisibility,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { TranscriptRow } from "./TranscriptRow";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
/** The active row lands a third of the way down so the next lines stay visible. */
const ACTIVE_ROW_OFFSET_RATIO = 3;
/**
 * Average height of a row. Only used for transcripts long enough to be windowed, where the rows
 * outside the window are replaced by two spacers of this height each; being off by a few pixels
 * only shifts the scrollbar.
 */
const ROW_HEIGHT_ESTIMATE_PX = 76;

export type SelectedWord = { segmentIndex: number; tokenIndex: number };

export type TranscriptPanelProps = {
  segments: readonly TranscriptSegment[];
  translations: readonly TranscriptSegment[] | undefined;
  language: string;
  activeIndex: number;
  positionMs: number;
  isKaraoke: boolean;
  visibility: SubtitleVisibility;
  isBilingual: boolean;
  autoScroll: boolean;
  selectedWord: SelectedWord | undefined;
  popoverContent: ReactNode;
  onSeek: (index: number) => void;
  onWord: (index: number, tokenIndex: number, word: string) => void;
  onPopoverClose: () => void;
  /** List items after the last sentence, such as listening mode's live rows. */
  footer?: ReactNode;
  /** Start times of the sentences saved for practice. */
  savedStartMs: ReadonlySet<number>;
  onToggleSave: (index: number) => void;
};

/** The scrolling list of sentences. Scrolls inside itself, never the page, to keep the active line in view. */
export function TranscriptPanel({
  segments,
  translations,
  language,
  activeIndex,
  positionMs,
  isKaraoke,
  visibility,
  isBilingual,
  autoScroll,
  selectedWord,
  popoverContent,
  onSeek,
  onWord,
  onPopoverClose,
  footer,
  savedStartMs,
  onToggleSave,
}: TranscriptPanelProps) {
  const t = useTranslations("videoStudy.transcript");
  const containerRef = useRef<HTMLUListElement>(null);
  const isWindowed = segments.length > VIDEO_STUDY_LIMITS.WINDOW_THRESHOLD;
  const [center, setCenter] = useState(0);
  const [lastActive, setLastActive] = useState(-1);
  if (activeIndex !== lastActive) {
    // A new playing sentence moves the window with it; set during render so no blank frame shows.
    setLastActive(activeIndex);
    if (activeIndex >= 0) setCenter(activeIndex);
  }
  const radius = VIDEO_STUDY_LIMITS.WINDOW_RADIUS;
  const from = isWindowed ? Math.max(0, center - radius) : 0;
  const to = isWindowed ? Math.min(segments.length, center + radius + 1) : segments.length;

  // Syncs the DOM scroll position with the playing sentence: an external system, not derived state.
  useEffect(() => {
    const container = containerRef.current;
    if (!autoScroll || !container || activeIndex < 0) return;
    const row = container.querySelector<HTMLElement>(`[data-segment-index="${activeIndex}"]`);
    const rowTop = row ? row.offsetTop : activeIndex * ROW_HEIGHT_ESTIMATE_PX;
    const behavior = window.matchMedia(REDUCED_MOTION_QUERY).matches ? "auto" : "smooth";
    container.scrollTo({ top: rowTop - container.clientHeight / ACTIVE_ROW_OFFSET_RATIO, behavior });
  }, [activeIndex, autoScroll]);

  function handleScroll(event: UIEvent<HTMLUListElement>) {
    if (!isWindowed) return;
    const container = event.currentTarget;
    const visibleCenter = Math.floor(
      (container.scrollTop + container.clientHeight / 2) / ROW_HEIGHT_ESTIMATE_PX,
    );
    // Re-centre only after drifting a third of the radius, so a slow scroll does not re-render on every event.
    if (Math.abs(visibleCenter - center) > radius / 3) setCenter(visibleCenter);
  }

  if (segments.length === 0) {
    return <EmptyState isCompact title={t("emptyTitle")} description={t("emptyDescription")} />;
  }

  return (
    <ul
      ref={containerRef}
      aria-label={t("label")}
      onScroll={handleScroll}
      className="relative flex max-h-112 flex-col gap-0.5 overflow-y-auto p-2 lg:max-h-none lg:min-h-0 lg:flex-1"
    >
      {from > 0 ? <li aria-hidden style={{ height: from * ROW_HEIGHT_ESTIMATE_PX }} /> : null}
      {segments.slice(from, to).map((segment, offset) => {
        const index = from + offset;
        return (
          <TranscriptRow
            key={`${segment.startMs}:${index}`}
            index={index}
            segment={segment}
            translation={translations?.[index]}
            language={language}
            isActive={index === activeIndex}
            positionMs={index === activeIndex ? positionMs : undefined}
            isKaraoke={isKaraoke}
            visibility={visibility}
            isBilingual={isBilingual}
            selectedToken={selectedWord?.segmentIndex === index ? selectedWord.tokenIndex : undefined}
            popoverContent={selectedWord?.segmentIndex === index ? popoverContent : null}
            onSeek={onSeek}
            onWord={onWord}
            onPopoverClose={onPopoverClose}
            isSaved={savedStartMs.has(segment.startMs)}
            onToggleSave={onToggleSave}
          />
        );
      })}
      {to < segments.length ? (
        <li aria-hidden style={{ height: (segments.length - to) * ROW_HEIGHT_ESTIMATE_PX }} />
      ) : null}
      {footer}
    </ul>
  );
}
