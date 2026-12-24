"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { TRUTH } from "@/entities/learning/examText/examText.games";
import { MISTAKE_QUESTION_KINDS } from "@/entities/learning/mistakes/mistakes.constants";
import type { MistakeQuestion } from "@/entities/learning/mistakes/mistakes.types";
import { MathText } from "@/features/learning/shared/math/MathText";
import { Check, X } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { optionLetter } from "../mistakes.ui";

const TILE =
  "flex min-h-12 w-full min-w-0 items-center gap-3 rounded-control border px-3 py-2.5 text-left text-sm transition-colors duration-fast";
const TONES = {
  IDLE: "cursor-pointer border-border bg-surface hover:border-border-strong",
  PICKED: "cursor-pointer border-brand bg-info-subtle",
  RIGHT: "border-success bg-success-subtle",
  WRONG: "border-danger bg-danger-subtle",
  REST: "border-border text-fg-muted",
} as const;
const JUDGE = "min-h-9 rounded-control border px-3 text-sm font-medium transition-colors duration-fast";

type Props = {
  question: MistakeQuestion;
  picked: readonly string[];
  /** Statements judged so far; a statement judged false is not the same as one not judged yet. */
  judged: ReadonlyMap<string, boolean>;
  isAnswered: boolean;
  onPick: (optionId: string) => void;
  onJudge: (optionId: string, isTrue: boolean) => void;
};

/** The options of a retried question: pick one, pick several, or judge each statement. */
export function QuestionOptions(props: Props) {
  return props.question.kind === MISTAKE_QUESTION_KINDS.STATEMENTS ? (
    <Statements {...props} />
  ) : (
    <Choices {...props} />
  );
}

function Choices({ question, picked, isAnswered, onPick }: Props) {
  const t = useTranslations("mistakes.answer"),
    tMarks = useTranslations("mistakes.practice.marks");
  const isTruth = question.kind === MISTAKE_QUESTION_KINDS.TRUE_FALSE;
  return (
    <ul className={cn("grid gap-2", isTruth && "grid-cols-2")}>
      {question.options.map((option, index) => {
        const isPicked = picked.includes(option.id);
        const tone = !isAnswered
          ? isPicked
            ? TONES.PICKED
            : TONES.IDLE
          : option.isCorrect
            ? TONES.RIGHT
            : isPicked
              ? TONES.WRONG
              : TONES.REST;
        return (
          <li key={option.id} className="min-w-0">
            <button
              type="button"
              aria-pressed={isPicked}
              disabled={isAnswered}
              onClick={() => onPick(option.id)}
              className={cn(TILE, tone)}
            >
              {isTruth ? null : <span className="shrink-0 font-semibold">{optionLetter(index)}</span>}
              <span className="min-w-0 flex-1 break-words">
                {isTruth ? t(option.id === TRUTH.TRUE ? "true" : "false") : <MathText text={option.text} />}
              </span>
              {isAnswered && option.isCorrect ? (
                <Mark isRight label={tMarks("right")} />
              ) : isAnswered && isPicked ? (
                <Mark label={tMarks("wrong")} />
              ) : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Statements({ question, judged, isAnswered, onJudge }: Props) {
  const t = useTranslations("mistakes.answer"),
    tMarks = useTranslations("mistakes.practice.marks");
  // Named by the drawn text: the raw one holds formula source and picture tags.
  const textId = useId();
  return (
    <ul className="divide-y divide-border rounded-control border border-border">
      {question.options.map((option, index) => {
        const given = judged.get(option.id);
        const isRight = given === option.isCorrect;
        return (
          <li key={option.id} className="flex min-w-0 flex-wrap items-center gap-3 px-3 py-2.5 text-sm">
            <span className="flex min-w-0 flex-1 basis-48 gap-3">
              <span className="font-semibold">{optionLetter(index)}</span>
              <span id={`${textId}-${option.id}`} className="min-w-0 break-words">
                <MathText text={option.text} />
              </span>
            </span>
            <span className="flex items-center gap-2" role="group" aria-labelledby={`${textId}-${option.id}`}>
              {[true, false].map((value) => (
                <button
                  key={String(value)}
                  type="button"
                  aria-pressed={given === value}
                  disabled={isAnswered}
                  onClick={() => onJudge(option.id, value)}
                  className={cn(
                    JUDGE,
                    isAnswered
                      ? value === option.isCorrect
                        ? TONES.RIGHT
                        : given === value
                          ? TONES.WRONG
                          : TONES.REST
                      : given === value
                        ? TONES.PICKED
                        : TONES.IDLE,
                  )}
                >
                  {t(value ? "true" : "false")}
                </button>
              ))}
              {isAnswered ? <Mark isRight={isRight} label={tMarks(isRight ? "right" : "wrong")} /> : null}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function Mark({ isRight = false, label }: { isRight?: boolean; label: string }) {
  return (
    <span className="shrink-0">
      <Icon icon={isRight ? Check : X} size="sm" className={isRight ? "text-success" : "text-danger"} />
      <span className="sr-only">{label}</span>
    </span>
  );
}
