"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { EXERCISE_OUTCOMES } from "@/entities/learning/videoPractice/videoPractice.constants";
import type {
  ExerciseOutcome,
  ExerciseSentence,
} from "@/entities/learning/videoPractice/videoPractice.types";
import { ReadingText } from "../pronunciation/ReadingText";

const OUTCOME_BADGES = {
  [EXERCISE_OUTCOMES.FINE]: "success",
  [EXERCISE_OUTCOMES.SHAKY]: "warning",
  [EXERCISE_OUTCOMES.MISSED]: "error",
} as const;

type Props = {
  sentence: ExerciseSentence;
  translation: string;
  /** Null when the learner looked at the answer without giving one. */
  outcome: ExerciseOutcome | null;
  showReadings: boolean;
  children?: ReactNode;
};

/** The answer after an exercise: how it went, the whole sentence and what it means. */
export function ExerciseAnswerPanel({ sentence, translation, outcome, showReadings, children }: Props) {
  const t = useTranslations("videoPractice.result");
  return (
    <div
      role="status"
      className="flex min-w-0 flex-col gap-3 rounded-card bg-surface-sunken p-4 motion-safe:animate-fade-in"
    >
      {outcome ? (
        <span className="self-start">
          <Badge variant={OUTCOME_BADGES[outcome]} label={t(outcome)} />
        </span>
      ) : null}
      <ReadingText
        text={sentence.text}
        language={sentence.language}
        pronunciation={sentence.pronunciation}
        showReadings={showReadings}
        className="text-lg leading-snug font-semibold text-fg"
      />
      {translation ? <p className="text-sm break-words text-fg-muted">{translation}</p> : null}
      {children}
    </div>
  );
}
