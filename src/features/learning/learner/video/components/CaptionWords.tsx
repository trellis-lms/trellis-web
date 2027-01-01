"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Popover } from "@astryxdesign/core/Popover";
import { matchingPieces, readingGroups } from "@/entities/learning/videoStudy/videoStudy.pronunciation";
import { tokenizeText } from "@/entities/learning/videoStudy/videoStudy.selectors";
import type { ReadingPiece } from "@/entities/learning/videoStudy/videoStudy.types";
import { cn } from "@/ui/lib/cn";
import { READING_LINE_CLASSES } from "../../practice/pronunciation/ReadingText";
import { ReadingWord } from "../../practice/pronunciation/ReadingWord";
import { useReadingStyle } from "../../practice/pronunciation/usePronunciation";
import { useFocusBackToWord, WORD_TOKEN_ATTRIBUTE } from "../hooks/useFocusBackToWord";
import { WORD_POPUP_STYLE } from "./wordPopup";

export type CaptionWordPress = {
  /** Token index of the word whose popup is open, if it is one of this line's. */
  selectedToken: number | undefined;
  popoverContent: ReactNode;
  onWord: (tokenIndex: number, word: string) => void;
  onPopoverClose: () => void;
};

type Props = CaptionWordPress & {
  text: string;
  language: string;
  pieces: readonly ReadingPiece[] | undefined;
  showReadings: boolean;
  className?: string;
};

/** The sentence under the video with every word pressable, laid out as `ReadingText` lays it out. */
export function CaptionWords({
  text,
  language,
  pieces,
  showReadings,
  className,
  selectedToken,
  popoverContent,
  onWord,
  onPopoverClose,
}: Props) {
  const t = useTranslations("videoStudy.transcript");
  const [style] = useReadingStyle(language);
  const { line, focusBack } = useFocusBackToWord<HTMLDivElement>();
  const hasReadings = showReadings && matchingPieces(text, pieces) !== undefined;
  const units = hasReadings
    ? readingGroups(text, language, pieces, style).map((group) => ({
        start: group.start,
        word: group.tokens.map((token) => token.text).join(""),
        isWord: group.tokens.some((token) => token.isWord),
        parts: group.reading ? group.parts : undefined,
      }))
    : tokenizeText(text, language).map((token, start) => ({
        start,
        word: token.text,
        isWord: token.isWord,
        parts: undefined,
      }));

  // A div, not a p: the popup's anchor is a block element and may sit among the words.
  return (
    <div
      ref={line}
      lang={language}
      className={cn("break-words", className, hasReadings && ["leading-loose", READING_LINE_CLASSES])}
    >
      {units.map(({ start, word, isWord, parts }) => {
        const content = parts ? <ReadingWord parts={parts} language={language} /> : word;
        if (!isWord) return <span key={start}>{content}</span>;
        const button = (
          <button
            type="button"
            {...{ [WORD_TOKEN_ATTRIBUTE]: start }}
            onClick={() => onWord(start, word)}
            className={cn(
              "inline rounded-control transition-colors duration-fast ease-standard hover:bg-surface-sunken hover:text-fg-brand focus-visible:outline-2 focus-visible:outline-ring",
              selectedToken === start && "bg-surface-sunken text-fg-brand underline",
            )}
          >
            {content}
          </button>
        );
        return selectedToken === start ? (
          <Popover
            key={start}
            isOpen
            onOpenChange={(open) => {
              if (open) return;
              onPopoverClose();
              focusBack(start);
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
          <span key={start}>{button}</span>
        );
      })}
    </div>
  );
}
