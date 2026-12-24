"use client";

import { cardReadingText, hasCardReadings } from "@/entities/learning/videoStudy/videoStudy.pronunciation";
import { useReadingStyle } from "./usePronunciation";

/** A saved card's reading in the learner's Chinese script; null when the card has none. */
export function useCardReading(pronunciation: readonly string[], language: string): string | null {
  const [style] = useReadingStyle(language);
  return hasCardReadings(pronunciation) ? cardReadingText(pronunciation, language, style) : null;
}
