import { readingParts } from "@/entities/learning/videoStudy/videoStudy.pronunciation";
import { cn } from "@/ui/lib/cn";

/** Wider gaps between words keep their readings apart; a margin on each word would also push its comma away. */
export const READING_LINE_CLASSES = "[word-spacing:0.25em]";
export const READING_CLASSES = "text-xs font-normal [word-spacing:normal] text-fg-muted";

type Props = {
  text: string;
  language: string;
  pronunciation: readonly string[] | undefined;
  showReadings: boolean;
  className?: string;
};

/** A sentence, with how each word is said above it when the learner asked for it. */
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
          // The stress mark in a reading is a place to break a line, which would cut the word under it in two.
          <ruby key={index} className="whitespace-nowrap">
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
