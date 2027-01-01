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
import { readingGroups } from "@/entities/learning/videoStudy/videoStudy.pronunciation";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { MASTERY } from "@/entities/learning/videoPractice/videoPractice.constants";
import type { Mastery } from "@/entities/learning/videoPractice/videoPractice.types";
import { BookmarkCheck, BookmarkPlus } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { MasteryMark } from "../../practice/MasteryMark";
import { READING_LINE_CLASSES } from "../../practice/pronunciation/ReadingText";
import { ReadingWord } from "../../practice/pronunciation/ReadingWord";
import { useReadingStyle } from "../../practice/pronunciation/usePronunciation";
import { CAPTION_SIZE_CLASSES, type CaptionSize } from "../hooks/useCaptionSize";
import { useFocusBackToWord, WORD_TOKEN_ATTRIBUTE } from "../hooks/useFocusBackToWord";
import { formatMs } from "../shared/video.format";
import { WORD_POPUP_STYLE } from "./wordPopup";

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
/** These scripts put no space between words, so a line may break before any word of them. */
const UNSPACED_SCRIPT = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;

/** Splits tokens at whitespace, or between words of an unspaced script, so each word stays glued to the punctuation around it. */
function groupTokens(tokens: readonly Token[]): TokenGroup[] {
  const groups: TokenGroup[] = [];
  tokens.forEach((token, tokenIndex) => {
    if (WHITESPACE.test(token.text)) {
      groups.push({ isSpace: true, start: tokenIndex, text: token.text });
      return;
    }
    const last = groups[groups.length - 1];
    const startsUnspacedWord =
      token.isWord &&
      UNSPACED_SCRIPT.test(token.text) &&
      last?.isSpace === false &&
      last.items.some((item) => item.token.isWord);
    if (last && !last.isSpace && !startsUnspacedWord) last.items.push({ token, tokenIndex });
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
  /** Left out where sentences cannot be saved. */
  onToggleSave: ((index: number) => void) | undefined;
  mastery: Mastery | undefined;
  showReadings: boolean;
  size: CaptionSize;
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
  mastery,
  showReadings,
  size,
}: TranscriptRowProps) {
  const t = useTranslations("videoStudy.transcript");
  const tokens = useMemo(() => tokenizeText(segment.text, language), [segment.text, language]);
  const timings = useMemo(
    () => (isKaraoke ? wordTimings(segment, language) : []),
    [isKaraoke, segment, language],
  );
  const spokenWord =
    isKaraoke && isActive && positionMs !== undefined ? activeWordIndex(timings, positionMs) : -1;
  // By the index of every token they cover: tokens under one reading are one word to press.
  const [readingStyle] = useReadingStyle(language);
  const readings = useMemo(
    () =>
      new Map(
        (showReadings ? readingGroups(segment.text, language, segment.pieces, readingStyle) : [])
          .filter((group) => group.reading)
          .flatMap((group) => group.tokens.map((_, offset) => [group.start + offset, group] as const)),
      ),
    [showReadings, segment, language, readingStyle],
  );
  const isCovered = (tokenIndex: number) => (readings.get(tokenIndex)?.start ?? tokenIndex) < tokenIndex;
  const { line, focusBack } = useFocusBackToWord<HTMLDivElement>();
  let wordCounter = -1;
  const isInteractive = visibility !== SUBTITLE_VISIBILITY.HIDDEN;

  return (
    <li
      data-segment-index={index}
      aria-current={isActive ? "true" : undefined}
      className={cn(
        "group grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-baseline gap-3 rounded-card px-3 py-2 transition-colors duration-fast ease-standard",
        isActive ? "bg-info-subtle" : "hover:bg-surface-hover",
      )}
    >
      <button
        type="button"
        onClick={() => onSeek(index)}
        aria-label={t("seekTo", { time: formatMs(segment.startMs) })}
        className={cn(
          "rounded-control text-left font-mono text-xs leading-5 hover:text-fg-brand focus-visible:outline-2 focus-visible:outline-ring",
          isActive ? "font-semibold text-fg-brand" : "text-fg-subtle",
        )}
      >
        {formatMs(segment.startMs)}
      </button>
      <div className="min-w-0 flex-1">
        <div
          ref={line}
          className={cn(
            "text-fg",
            CAPTION_SIZE_CLASSES[size].line,
            showReadings && `leading-loose ${READING_LINE_CLASSES}`,
            TEXT_VISIBILITY_CLASSES[visibility],
          )}
        >
          {groupTokens(tokens).map((group) =>
            group.isSpace ? (
              isCovered(group.start) ? null : (
                <span key={group.start}>{group.text}</span>
              )
            ) : (
              // Buttons are atomic inline boxes, so a line could break between a word and the comma
              // after it; a non-breaking group keeps "you," together.
              <span key={group.start} className="whitespace-nowrap">
                {group.items.map(({ token, tokenIndex }) => {
                  const reading = readings.get(tokenIndex);
                  if (token.isWord) wordCounter += 1;
                  if (isCovered(tokenIndex)) return null;
                  if (!token.isWord && !reading) return <span key={tokenIndex}>{token.text}</span>;
                  const word = reading ? reading.tokens.map((part) => part.text).join("") : token.text;
                  const firstWord = token.isWord ? wordCounter : wordCounter + 1;
                  const wordCount = reading?.tokens.filter((part) => part.isWord).length ?? 1;
                  const isSpoken = spokenWord >= firstWord && spokenWord < firstWord + wordCount;
                  const button = (
                    <button
                      type="button"
                      {...{ [WORD_TOKEN_ATTRIBUTE]: tokenIndex }}
                      disabled={!isInteractive}
                      onClick={() => onWord(index, tokenIndex, word)}
                      className={cn(
                        WORD_BASE_CLASSES,
                        isSpoken ? "bg-brand text-on-brand" : null,
                        selectedToken === tokenIndex ? "bg-surface-raised text-fg-brand underline" : null,
                      )}
                    >
                      {reading ? <ReadingWord parts={reading.parts} language={language} /> : word}
                    </button>
                  );
                  return selectedToken === tokenIndex ? (
                    <Popover
                      key={tokenIndex}
                      isOpen
                      onOpenChange={(open) => {
                        if (open) return;
                        onPopoverClose();
                        focusBack(tokenIndex);
                      }}
                      label={t("wordPopover", { word })}
                      content={popoverContent}
                      presentation="adaptive"
                      width={320}
                      style={WORD_POPUP_STYLE}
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
          <p className={cn("mt-0.5 text-fg-muted", CAPTION_SIZE_CLASSES[size].lineTranslation)}>
            {translation.text}
          </p>
        ) : null}
      </div>
      <div className={cn("flex items-center gap-1 self-start", showReadings ? "pt-1.5" : null)}>
        {onToggleSave ? (
          <button
            type="button"
            onClick={() => onToggleSave(index)}
            aria-pressed={isSaved}
            aria-label={isSaved ? t("unsaveSentence") : t("saveSentence")}
            title={isSaved ? t("unsaveSentence") : t("saveSentence")}
            className={cn(
              "grid size-7 place-items-center rounded-control transition-opacity duration-fast ease-standard hover:bg-surface-sunken focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-ring",
              isSaved ? "text-fg-brand" : "text-fg-subtle opacity-0 group-hover:opacity-100",
            )}
          >
            <Icon icon={isSaved ? BookmarkCheck : BookmarkPlus} size="sm" />
          </button>
        ) : null}
        {mastery && mastery !== MASTERY.NEW ? <MasteryMark mastery={mastery} /> : null}
      </div>
    </li>
  );
});
