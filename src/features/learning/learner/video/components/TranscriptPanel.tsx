"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject, type UIEvent } from "react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  VIDEO_STUDY_LIMITS,
  type SubtitleVisibility,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import type { Mastery } from "@/entities/learning/videoPractice/videoPractice.types";
import { TranscriptRow } from "./TranscriptRow";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
/** The active row lands a third of the way down so the next lines stay visible. */
const ACTIVE_ROW_OFFSET_RATIO = 3;
/**
 * Average height of a row until the rendered rows are measured. Only used for transcripts long
 * enough to be windowed, where the rows outside the window are replaced by two spacers.
 */
const ROW_HEIGHT_ESTIMATE_PX = 76;
/**
 * Re-measure when the rows differ from the spacers by more than this. A phone wraps each sentence
 * onto more lines, nearly doubling the row; spacers sized for a desktop row then shrink the page
 * as the window moves, and the page jumps under the learner's finger.
 */
const ROW_HEIGHT_TOLERANCE_PX = 8;

/** `word` is what was pressed: several tokens when they share one reading. */
export type SelectedWord = { segmentIndex: number; tokenIndex: number; word: string };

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
  onToggleSave: ((index: number) => void) | undefined;
  /**
   * What stays pinned over the top of the page while it scrolls (the player on a phone). Below the
   * desktop layout the list grows with the page instead of scrolling inside a box of its own, so
   * the active line is placed under this, not under the top of the window.
   */
  pinnedTopRef?: RefObject<HTMLElement | null>;
  /** How well each sentence is known, in the order of `segments`; empty while nothing is tracked. */
  mastery: readonly Mastery[];
  showReadings: boolean;
};

/** Whether the list scrolls inside itself (desktop) rather than with the page (phone, tablet). */
function scrollsItself(container: HTMLElement): boolean {
  return getComputedStyle(container).overflowY !== "visible";
}

/**
 * The list of sentences, keeping the active line in view. On a desktop it scrolls inside the
 * study panel; on smaller screens it is part of the page, because a scroll box nested in a
 * scrolling page traps the finger and shows only a few lines under the pinned player.
 */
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
  pinnedTopRef,
  mastery,
  showReadings,
}: TranscriptPanelProps) {
  const t = useTranslations("videoStudy.transcript");
  const containerRef = useRef<HTMLUListElement>(null);
  const isWindowed = segments.length > VIDEO_STUDY_LIMITS.WINDOW_THRESHOLD;
  const [center, setCenter] = useState(0);
  const [rowHeight, setRowHeight] = useState(ROW_HEIGHT_ESTIMATE_PX);
  const [lastActive, setLastActive] = useState(-1);
  if (activeIndex !== lastActive) {
    // A new playing sentence moves the window with it; set during render so no blank frame shows.
    setLastActive(activeIndex);
    if (activeIndex >= 0) setCenter(activeIndex);
  }
  const radius = VIDEO_STUDY_LIMITS.WINDOW_RADIUS;
  const from = isWindowed ? Math.max(0, center - radius) : 0;
  const to = isWindowed ? Math.min(segments.length, center + radius + 1) : segments.length;

  function recenter(visibleCenter: number) {
    // Re-centre only after drifting a third of the radius, so a slow scroll does not re-render on every event.
    if (Math.abs(visibleCenter - center) > radius / 3) setCenter(visibleCenter);
  }

  // Syncs the DOM scroll position with the playing sentence: an external system, not derived state.
  useEffect(() => {
    const container = containerRef.current;
    if (!autoScroll || !container || activeIndex < 0) return;
    const row = container.querySelector<HTMLElement>(`[data-segment-index="${activeIndex}"]`);
    const behavior = window.matchMedia(REDUCED_MOTION_QUERY).matches ? "auto" : "smooth";
    if (scrollsItself(container)) {
      const rowTop = row ? row.offsetTop : activeIndex * rowHeight;
      container.scrollTo({ top: rowTop - container.clientHeight / ACTIVE_ROW_OFFSET_RATIO, behavior });
      return;
    }
    const pinned = pinnedTopRef?.current?.offsetHeight ?? 0;
    const rowTopOnPage = row
      ? row.getBoundingClientRect().top + window.scrollY
      : container.getBoundingClientRect().top + window.scrollY + activeIndex * rowHeight;
    const visibleHeight = window.innerHeight - pinned;
    window.scrollTo({ top: rowTopOnPage - pinned - visibleHeight / ACTIVE_ROW_OFFSET_RATIO, behavior });
  }, [activeIndex, autoScroll, pinnedTopRef, rowHeight]);

  // When the list scrolls with the page, the window's scroll moves the rendered window of rows.
  useEffect(() => {
    const container = containerRef.current;
    if (!isWindowed || !container || scrollsItself(container)) return;
    function handleWindowScroll() {
      if (!container) return;
      const pinned = pinnedTopRef?.current?.offsetHeight ?? 0;
      const viewCenter = pinned + (window.innerHeight - pinned) / 2;
      const offset = viewCenter - container.getBoundingClientRect().top;
      const visibleCenter = Math.floor(offset / rowHeight);
      if (Math.abs(visibleCenter - center) > radius / 3) setCenter(visibleCenter);
    }
    window.addEventListener("scroll", handleWindowScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleWindowScroll);
  }, [isWindowed, center, radius, pinnedTopRef, rowHeight]);

  // Sizes the spacers from the rows the browser actually laid out: a DOM measurement, not derived state.
  useEffect(() => {
    const container = containerRef.current;
    if (!isWindowed || !container) return;
    const rows = container.querySelectorAll<HTMLElement>("[data-segment-index]");
    const first = rows[0];
    const last = rows[rows.length - 1];
    if (!first || !last || rows.length < 2) return;
    const measured = (last.offsetTop + last.offsetHeight - first.offsetTop) / rows.length;
    if (Math.abs(measured - rowHeight) > ROW_HEIGHT_TOLERANCE_PX) setRowHeight(measured);
    // Rows change height with the sentences shown and with a translation line under each.
  }, [isWindowed, rowHeight, from, to, segments, translations, isBilingual, showReadings]);

  function handleScroll(event: UIEvent<HTMLUListElement>) {
    if (!isWindowed) return;
    const container = event.currentTarget;
    recenter(Math.floor((container.scrollTop + container.clientHeight / 2) / rowHeight));
  }

  if (segments.length === 0) {
    return <EmptyState isCompact title={t("emptyTitle")} description={t("emptyDescription")} />;
  }

  return (
    <ul
      ref={containerRef}
      aria-label={t("label")}
      onScroll={handleScroll}
      className="relative flex flex-col gap-0.5 p-2 lg:min-h-0 lg:flex-1 lg:overflow-y-auto"
    >
      {from > 0 ? <li aria-hidden className="shrink-0" style={{ height: from * rowHeight }} /> : null}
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
            mastery={mastery[index]}
            showReadings={showReadings}
          />
        );
      })}
      {to < segments.length ? (
        <li aria-hidden className="shrink-0" style={{ height: (segments.length - to) * rowHeight }} />
      ) : null}
      {footer}
    </ul>
  );
}
