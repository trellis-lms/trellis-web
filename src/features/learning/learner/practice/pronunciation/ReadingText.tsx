"use client";

import { matchingPieces, readingGroups } from "@/entities/learning/videoStudy/videoStudy.pronunciation";
import type { ReadingPiece } from "@/entities/learning/videoStudy/videoStudy.types";
import { cn } from "@/ui/lib/cn";
import { ReadingWord } from "./ReadingWord";
import { useReadingStyle } from "./usePronunciation";

/** Wider gaps between words keep their readings apart; a margin on each word would also push its comma away. */
export const READING_LINE_CLASSES = "[word-spacing:0.25em]";

type Props = {
  text: string;
  language: string;
  pieces: readonly ReadingPiece[] | undefined;
  showReadings: boolean;
  className?: string;
};

/** A sentence, with how each word is said when the learner asked for it. */
export function ReadingText({ text, language, pieces, showReadings, className }: Props) {
  const [style] = useReadingStyle(language);
  if (!showReadings || !matchingPieces(text, pieces))
    return (
      <p lang={language} className={cn("break-words", className)}>
        {text}
      </p>
    );
  return (
    <p lang={language} className={cn("break-words", className, "leading-loose", READING_LINE_CLASSES)}>
      {readingGroups(text, language, pieces, style).map((group) =>
        group.reading ? (
          <ReadingWord key={group.start} parts={group.parts} language={language} />
        ) : (
          <span key={group.start}>{group.tokens.map((token) => token.text).join("")}</span>
        ),
      )}
    </p>
  );
}
