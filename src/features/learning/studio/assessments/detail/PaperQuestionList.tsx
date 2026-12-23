"use client";
import { MathText } from "@/features/learning/shared/math/MathText";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import type { QuestionPayload } from "@/entities/learning/assessment/question.types";
import { BOOLEAN_OPTIONS } from "@/entities/learning/assessment/question.constants";
import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";

// Options are lettered A, B, C… as on the printed paper.
const LETTER_A = 65;
const optionLetter = (index: number) => String.fromCharCode(LETTER_A + index);
// Short options sit side by side, long ones one per line, as a printed paper does.
const SHORT_OPTION_CHARS = 24;

export type PaperQuestion = {
  id: string;
  /** Absent when the question can no longer be read. */
  payload: QuestionPayload | undefined;
  points: number;
  note?: string;
};

/**
 * The paper as a student receives it: every question with its lettered options, the key under it
 * and, on demand, the explanation. It never shows internal ids, and the key only when `showKey`.
 * `allExplained` opens every explanation; one question can still be toggled.
 */
export function PaperQuestionList({
  items,
  showKey,
  allExplained,
  className = "",
  firstNumber = 1,
}: {
  items: readonly PaperQuestion[];
  showKey: boolean;
  allExplained: boolean;
  className?: string;
  /** Numbering runs on across sections. */
  firstNumber?: number;
}) {
  const t = useTranslations("instructor.exams.paper"),
    tLive = useTranslations("instructor.live");
  // Questions toggled against the paper-wide setting.
  const [flipped, setFlipped] = useState<ReadonlySet<string>>(new Set());
  const explained = new Set(flipped);
  function toggle(id: string) {
    const next = new Set(flipped);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setFlipped(next);
  }
  return (
    <ol className={`flex flex-col divide-y divide-border ${className}`}>
      {items.map(({ id, payload, points, note }, index) => {
        if (!payload)
          return (
            <li key={id} className="py-5 text-sm text-fg-muted">
              {t("missing", { number: firstNumber + index })}
            </li>
          );
        const letterOf = (i: number) =>
          payload.statementGroup ? optionLetter(i).toLowerCase() : optionLetter(i);
        const keyIds = payload.correctOptionIds ?? [payload.correctOptionId];
        const keyLetters = payload.options
          .map((option, i) => (keyIds.includes(option.id) ? letterOf(i) : null))
          .filter((letter) => letter !== null)
          .join(", ");
        const short = payload.options.every((option) => option.text.length <= SHORT_OPTION_CHARS);
        const open = allExplained !== explained.has(id);
        return (
          <li key={id} className="min-w-0 py-6">
            <p className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-semibold">{t("question", { number: firstNumber + index })}</span>
              <span className="text-xs text-fg-muted">{t("points", { points })}</span>
            </p>
            {payload.passage ? (
              <blockquote className="mt-3 rounded-control bg-canvas p-3 text-sm leading-relaxed whitespace-pre-wrap">
                {payload.passage}
              </blockquote>
            ) : null}
            {note ? <p className="mt-1 text-xs text-fg-muted">{note}</p> : null}
            <p className="mt-2 text-base leading-relaxed break-words whitespace-pre-wrap">
              <MathText text={payload.prompt} />
            </p>

            {payload.options.length ? (
              <ul className={`mt-4 grid gap-x-6 gap-y-3 ${short ? "grid-cols-2 sm:grid-cols-4" : ""}`}>
                {payload.options.map((option, i) => (
                  <li key={option.id} className="flex min-w-0 gap-2 text-sm">
                    <span className="font-semibold">{letterOf(i)}.</span>
                    <span className="min-w-0 break-words">
                      {payload.kind === QUESTION_KINDS.TRUE_FALSE ? (
                        tLive(option.id === BOOLEAN_OPTIONS[0]?.id ? "true" : "false")
                      ) : (
                        <MathText text={option.text} />
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
            {payload.matching ? (
              <ul className="mt-4 flex flex-col gap-2 text-sm">
                {payload.matching.left.map((item) => (
                  <li key={item.id} className="break-words">
                    {item.text}
                  </li>
                ))}
              </ul>
            ) : null}

            {showKey ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <p className="min-w-0 text-sm font-medium break-words text-success">
                  {keyLetters
                    ? t("key", { answer: keyLetters })
                    : payload.matching
                      ? t("key", {
                          answer: payload.matching.answer
                            .map(
                              (pair) =>
                                `${payload.matching?.left.find((l) => l.id === pair.leftId)?.text ?? ""} → ${
                                  payload.matching?.right.find((r) => r.id === pair.rightId)?.text ?? ""
                                }`,
                            )
                            .join("; "),
                        })
                      : payload.ordering
                        ? t("key", {
                            answer: payload.ordering.answer
                              .map(
                                (itemId) =>
                                  payload.ordering?.items.find((item) => item.id === itemId)?.text ?? "",
                              )
                              .join(" → "),
                          })
                        : payload.acceptedAnswers.length
                          ? t("key", { answer: payload.acceptedAnswers.join(" / ") })
                          : payload.kind === QUESTION_KINDS.ESSAY
                            ? t("teacherGraded")
                            : null}
                </p>
                {payload.rationale ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    label={t(open ? "hideExplanation" : "showExplanation")}
                    onClick={() => toggle(id)}
                  />
                ) : null}
              </div>
            ) : null}
            {showKey && open && payload.rationale ? (
              <p className="mt-2 rounded-control bg-canvas p-3 text-sm leading-relaxed whitespace-pre-wrap">
                {payload.rationale}
              </p>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
