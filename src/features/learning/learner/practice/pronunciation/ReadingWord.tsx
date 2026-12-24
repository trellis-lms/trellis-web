"use client";

import { useTranslations } from "next-intl";
import { ANSWER_LANGUAGES, baseLanguageOf } from "@/entities/learning/answerText/answerText.constants";
import type { ReadingPart } from "@/entities/learning/videoStudy/videoStudy.pronunciation";
import { cn } from "@/ui/lib/cn";

/** The word comes first and its reading under it: the eye meets the word before how it is said. */
const UNDER_CLASSES = "whitespace-nowrap [ruby-position:under]";
/** Furigana stands over the kanji, as in every Japanese book. */
const OVER_CLASSES = "whitespace-nowrap [ruby-position:over]";
const READING_CLASSES = "text-xs font-normal [word-spacing:normal] text-fg-muted";
/** Keeps neighbours apart where every word has a reading and no space follows it, as in Chinese. */
const APART_CLASSES = "px-0.5";
const UNCERTAIN_MARK = "?";

/** One reading; an unsure one ends in a question mark, so it is not told apart by looks alone. */
function Reading({ part }: { part: ReadingPart }) {
  const t = useTranslations("videoPractice.pronunciation");
  if (!part.isUncertain) return part.reading;
  return (
    <span title={t("uncertain")}>
      {part.reading}
      <span className="font-semibold text-warning">{UNCERTAIN_MARK}</span>
    </span>
  );
}

/** A word with how it is said: over each kanji in Japanese, under the whole word elsewhere. */
export function ReadingWord({ parts, language }: { parts: readonly ReadingPart[]; language: string }) {
  if (baseLanguageOf(language) === ANSWER_LANGUAGES.JA)
    return (
      <span className="whitespace-nowrap">
        {parts.map((part, index) =>
          part.reading ? (
            <ruby key={index} className={OVER_CLASSES}>
              {part.text}
              <rt className={READING_CLASSES}>
                <Reading part={part} />
              </rt>
            </ruby>
          ) : (
            <span key={index}>{part.text}</span>
          ),
        )}
      </span>
    );
  return (
    // The stress mark in a reading is a place to break a line, which would cut its word in two.
    <ruby className={UNDER_CLASSES}>
      {parts.map((part) => part.text).join("")}
      <rt className={cn(READING_CLASSES, APART_CLASSES)}>
        {parts
          .filter((part) => part.reading)
          .map((part, index) => (
            <span key={index}>
              {index > 0 ? " " : null}
              <Reading part={part} />
            </span>
          ))}
      </rt>
    </ruby>
  );
}
