"use client";

import { memo, useMemo, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { Popover } from "@astryxdesign/core/Popover";
import {
  SUBTITLE_VISIBILITY,
  type SubtitleVisibility,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import {
  activeWordIndex,
  tokenizeText,
  wordTimings,
} from "@/entities/learning/videoStudy/videoStudy.selectors";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { BookmarkCheck, BookmarkPlus } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { formatMs } from "../shared/video.format";

const TEXT_VISIBILITY_CLASSES: Record<SubtitleVisibility, string> = {
  [SUBTITLE_VISIBILITY.SHOWN]: "",
  // Hover or focus reveals a blurred line, so the learner can peek without changing the mode.
  [SUBTITLE_VISIBILITY.BLURRED]:
    "blur-sm select-none transition-[filter] duration-fast ease-standard hover:blur-none focus-within:blur-none",
  [SUBTITLE_VISIBILITY.HIDDEN]: "rounded-control bg-surface-sunken text-transparent select-none",
};

// No horizontal padding: a word button must take exactly the width of its text, or spaces
// before punctuation ("ready ?") appear between buttons and the following token.
const WORD_BASE_CLASSES =
  "inline rounded-control text-left transition-colors duration-fast ease-standard hover:bg-surface-sunken hover:text-fg-brand focus-visible:outline-2 focus-visible:outline-ring";

type Token = ReturnType<typeof tokenizeText>[number];
type TokenGroup =
  | { isSpace: true; start: number; text: string }
  | { isSpace: false; start: number; items: { token: Token; tokenIndex: number }[] };

const WHITESPACE = /^\s+$/u;

/** Splits tokens at whitespace so each word stays glued to the punctuation around it. */
function groupTokens(tokens: readonly Token[]): TokenGroup[] {
  const groups: TokenGroup[] = [];
  tokens.forEach((token, tokenIndex) => {
    if (WHITESPACE.test(token.text)) {
      groups.push({ isSpace: true, start: tokenIndex, text: token.text });
      return;
    }
    const last = groups[groups.length - 1];
    if (last && !last.isSpace) last.items.push({ token, tokenIndex });
    else groups.push({ isSpace: false, start: tokenIndex, items: [{ token, tokenIndex }] });
  });
  return groups;
}

export type TranscriptRowProps = {
  index: number;
  segment: TranscriptSegment;
  translation: TranscriptSegment | undefined;
  language: string;
  isActive: boolean;
  /** Only the playing row of a generated track needs the position, so other rows stay memoised. */
  positionMs: number | undefined;
  isKaraoke: boolean;
  visibility: SubtitleVisibility;
  isBilingual: boolean;
  /** Token index of the word whose popover is open in this row. */
  selectedToken: number | undefined;
  popoverContent: ReactNode;
  onSeek: (index: number) => void;
  onWord: (index: number, tokenIndex: number, word: string) => void;
  onPopoverClose: () => void;
  /** Whether the sentence is saved for practice; the save button shows on hover unless it is. */
  isSaved: boolean;
  onToggleSave: (index: number) => void;
};

/**
 * One sentence: a timestamp button, the words as buttons, and the translation under it. Memoised
 * because the page re-renders on every player poll and a long transcript has thousands of rows.
 */
export const TranscriptRow = memo(function TranscriptRow({
  index,
  segment,
  translation,
  language,
  isActive,
  positionMs,
  isKaraoke,
  visibility,
  isBilingual,
  selectedToken,
  popoverContent,
  onSeek,
  onWord,
  onPopoverClose,
  isSaved,
  onToggleSave,
}: TranscriptRowProps) {
  const t = useTranslations("videoStudy.transcript");
  const tokens = useMemo(() => tokenizeText(segment.text, language), [segment.text, language]);
  const timings = useMemo(
    () => (isKaraoke ? wordTimings(segment, language) : []),
    [isKaraoke, segment, language],
  );
  const spokenWord =
    isKaraoke && isActive && positionMs !== undefined ? activeWordIndex(timings, positionMs) : -1;
  let wordCounter = -1;
  const isInteractive = visibility !== SUBTITLE_VISIBILITY.HIDDEN;

  return (
    <li
      data-segment-index={index}
      aria-current={isActive ? "true" : undefined}
      className={cn(
        "group grid grid-cols-[3rem_minmax(0,1fr)_auto] gap-3 rounded-card px-3 py-3 transition-colors duration-fast ease-standard",
        isActive ? "bg-info-subtle" : "hover:bg-surface-hover",
      )}
    >
      <button
        type="button"
        onClick={() => onSeek(index)}
        aria-label={t("seekTo", { time: formatMs(segment.startMs) })}
        className={cn(
          "self-start rounded-control py-1 text-left font-mono text-xs leading-5 hover:text-fg-brand focus-visible:outline-2 focus-visible:outline-ring",
          isActive ? "font-semibold text-fg-brand" : "text-fg-subtle",
        )}
      >
        {formatMs(segment.startMs)}
      </button>
      <div className="min-w-0 flex-1">
        <div className={cn("text-base leading-7 text-fg", TEXT_VISIBILITY_CLASSES[visibility])}>
          {groupTokens(tokens).map((group) =>
            group.isSpace ? (
              <span key={group.start}>{group.text}</span>
            ) : (
              // Buttons are atomic inline boxes, so a line could break between a word and the comma
              // after it; a non-breaking group keeps "you," together.
              <span key={group.start} className="whitespace-nowrap">
                {group.items.map(({ token, tokenIndex }) => {
                  if (!token.isWord) return <span key={tokenIndex}>{token.text}</span>;
                  wordCounter += 1;
                  const isSpoken = wordCounter === spokenWord;
                  const button = (
                    <button
                      type="button"
                      disabled={!isInteractive}
                      onClick={() => onWord(index, tokenIndex, token.text)}
                      className={cn(
                        WORD_BASE_CLASSES,
                        isSpoken ? "bg-brand text-on-brand" : null,
                        selectedToken === tokenIndex ? "bg-surface-raised text-fg-brand underline" : null,
                      )}
                    >
                      {token.text}
                    </button>
                  );
                  return selectedToken === tokenIndex ? (
                    <Popover
                      key={tokenIndex}
                      isOpen
                      onOpenChange={(open) => {
                        if (!open) onPopoverClose();
                      }}
                      label={t("wordPopover", { word: token.text })}
                      content={popoverContent}
                      width={320}
                    >
                      {button}
                    </Popover>
                  ) : (
                    <span key={tokenIndex}>{button}</span>
                  );
                })}
              </span>
            ),
          )}
        </div>
        {isBilingual && translation ? (
          <p className="mt-0.5 text-sm leading-6 text-fg-muted">{translation.text}</p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => onToggleSave(index)}
        aria-pressed={isSaved}
        aria-label={isSaved ? t("unsaveSentence") : t("saveSentence")}
        title={isSaved ? t("unsaveSentence") : t("saveSentence")}
        className={cn(
          "grid size-7 place-items-center self-start rounded-control transition-opacity duration-fast ease-standard hover:bg-surface-sunken focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-ring",
          isSaved ? "text-fg-brand" : "text-fg-subtle opacity-0 group-hover:opacity-100",
        )}
      >
        <Icon icon={isSaved ? BookmarkCheck : BookmarkPlus} size="sm" />
      </button>
    </li>
  );
});
