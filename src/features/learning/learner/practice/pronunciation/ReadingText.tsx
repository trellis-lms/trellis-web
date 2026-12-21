import { readingParts } from "@/entities/learning/videoStudy/videoStudy.pronunciation";
import { cn } from "@/ui/lib/cn";

/** Wider gaps between words keep their readings apart; a margin on each word would also push its comma away. */
export const READING_LINE_CLASSES = "[word-spacing:0.25em]";
/** The word comes first and its reading under it: the eye meets the word before how it is said. */
export const READING_WORD_CLASSES = "whitespace-nowrap [ruby-position:under]";
/** The side padding keeps neighbours apart where words have no space between them, as in Chinese. */
export const READING_CLASSES = "px-0.5 text-xs font-normal [word-spacing:normal] text-fg-muted";

type Props = {
  text: string;
  language: string;
  pronunciation: readonly string[] | undefined;
  showReadings: boolean;
  className?: string;
};

/** A sentence, with how each word is said under it when the learner asked for it. */
export function ReadingText({ text, language, pronunciation, showReadings, className }: Props) {
  if (!showReadings || !pronunciation?.length)
    return (
      <p lang={language} className={cn("break-words", className)}>
        {text}
      </p>
    );
  return (
    <p lang={language} className={cn("break-words", className, "leading-loose", READING_LINE_CLASSES)}>
      {readingParts(text, language, pronunciation).map((part, index) =>
        part.reading ? (
          // The stress mark in a reading is a place to break a line, which would cut its word in two.
          <ruby key={index} className={READING_WORD_CLASSES}>
            {part.text}
            <rt className={READING_CLASSES}>{part.reading}</rt>
          </ruby>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </p>
  );
}
