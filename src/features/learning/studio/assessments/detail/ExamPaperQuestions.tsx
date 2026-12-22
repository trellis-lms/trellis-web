"use client";
import { MathText } from "@/features/learning/shared/math/MathText";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { INSTRUCTOR_CAPABILITIES as C } from "@/entities/instructor/model/instructor.constants";
import { scorePoints } from "@/entities/learning/assessment/scoring";
import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";

// Options are lettered A, B, C… as on the printed paper.
const LETTER_A = 65;
const optionLetter = (index: number) => String.fromCharCode(LETTER_A + index);
// Short options sit side by side, long ones one per line, as a printed paper does.
const SHORT_OPTION_CHARS = 24;

/**
 * The paper as a student receives it: every question with its lettered options, the key under it
 * and, on demand, the explanation. It never shows internal ids, and the key only to a teacher
 * allowed to read it. `allExplained` opens every explanation; one question can still be toggled.
 */
export function ExamPaperQuestions({
  questionRevisionIds,
  pointUnits,
  allExplained,
  className = "",
}: {
  questionRevisionIds: readonly string[];
  pointUnits: Readonly<Record<string, number>>;
  allExplained: boolean;
  className?: string;
}) {
  const t = useTranslations("instructor.exams.paper");
  const preview = useInstructorPreview();
  const showKey = instructorCan(preview.persona, C.ANSWER_READ);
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
      {questionRevisionIds.map((id, index) => {
        const payload = resolveQuestionRevision(preview.model, id)?.revision.payload;
        if (!payload)
          return (
            <li key={id} className="py-5 text-sm text-fg-muted">
              {t("missing", { number: index + 1 })}
            </li>
          );
        const keyIds = payload.correctOptionIds ?? [payload.correctOptionId];
        const keyLetters = payload.options
          .map((option, i) => (keyIds.includes(option.id) ? optionLetter(i) : null))
          .filter((letter) => letter !== null)
          .join(", ");
        const short = payload.options.every((option) => option.text.length <= SHORT_OPTION_CHARS);
        const open = allExplained !== explained.has(id);
        return (
          <li key={id} className="min-w-0 py-6">
            <p className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-semibold">{t("question", { number: index + 1 })}</span>
              <span className="text-xs text-fg-muted">
                {t("points", { points: scorePoints(pointUnits[id] ?? 0) })}
              </span>
            </p>
            {payload.passage ? (
              <blockquote className="mt-3 rounded-control bg-canvas p-3 text-sm leading-relaxed whitespace-pre-wrap">
                {payload.passage}
              </blockquote>
            ) : null}
            <p className="mt-2 text-base leading-relaxed whitespace-pre-wrap">
              <MathText text={payload.prompt} />
            </p>

            {payload.options.length ? (
              <ul className={`mt-4 grid gap-x-6 gap-y-3 ${short ? "grid-cols-2 sm:grid-cols-4" : ""}`}>
                {payload.options.map((option, i) => (
                  <li key={option.id} className="flex min-w-0 gap-2 text-sm">
                    <span className="font-semibold">{optionLetter(i)}.</span>
                    <span className="min-w-0 break-words">{option.text}</span>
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
