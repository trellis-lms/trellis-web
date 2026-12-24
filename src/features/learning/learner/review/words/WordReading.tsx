"use client";

import { useCardReading } from "@/features/learning/learner/practice/pronunciation/useCardReading";

type Props = { pronunciation: readonly string[]; language: string };

/** How a word is said, on its own line under the word. Nothing when the reading is not known. */
export function WordReading({ pronunciation, language }: Props) {
  const reading = useCardReading(pronunciation, language);
  return reading ? (
    <span className="block text-xs font-normal break-words text-fg-muted">{reading}</span>
  ) : null;
}
