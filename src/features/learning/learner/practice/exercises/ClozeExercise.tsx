"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { TextInput } from "@astryxdesign/core/TextInput";
import { gradeExercise } from "@/entities/learning/videoPractice/exerciseRegistry";
import { isClozeAnswerCorrect } from "@/entities/learning/videoStudy/videoStudy.cloze";
import { Volume2 } from "@/ui/icons/lucide";
import type { ExerciseProps } from "./exercise.types";

const PLAY_ONCE = 1;
const CORRECT_STATUS = { type: "success" } as const;
const WRONG_STATUS = { type: "error" } as const;
const CHARACTER_WIDTH_PX = 12;
/** Room for the padding and the right or wrong mark. */
const BLANK_EXTRA_PX = 44;
const MIN_BLANK_WIDTH_PX = 96;

/** Fill in the hidden words. Which words hide is fixed by rule, so a sentence always reads the same. */
export default function ClozeExercise({
  item,
  audio,
  onResult,
  isOneShot = false,
  isHintHidden = false,
}: ExerciseProps<"cloze">) {
  const t = useTranslations("videoStudy.cloze");
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [score, setScore] = useState<{ correct: number; total: number } | null>(null);
  const [isRevealed, setRevealed] = useState(false);
  const blanks = item.parts.flatMap((part) => (part.kind === "blank" ? [part] : []));
  const hasAnswer = blanks.some((blank) => (answers[blank.slot] ?? "").trim().length > 0);
  const isLocked = isRevealed || (isOneShot && score !== null);

  function check() {
    const result = gradeExercise(item, {
      typed: blanks.map((blank) => answers[blank.slot] ?? ""),
      selfRating: null,
    });
    setScore({ correct: result.correctCount, total: result.totalCount });
    onResult(result);
  }

  if (!blanks.length) return <p className="text-sm text-fg-muted">{t("noBlanks")}</p>;
  return (
    <div className="flex flex-col gap-4">
      {isHintHidden ? null : <p className="text-sm text-fg-muted">{t("hint")}</p>}
      <div className="text-xl leading-loose text-fg">
        {item.parts.map((part, position) =>
          part.kind === "text" ? (
            <span key={position}>{part.text}</span>
          ) : (
            <div key={position} className="mx-1 inline-block align-middle">
              <TextInput
                label={t("blankLabel", { number: part.slot + 1 })}
                isLabelHidden
                size="sm"
                value={isRevealed ? part.answer : (answers[part.slot] ?? "")}
                isReadOnly={isLocked}
                onChange={(value) => {
                  setAnswers((current) => ({ ...current, [part.slot]: value }));
                  setScore(null);
                }}
                onEnter={() => {
                  if (hasAnswer && !isLocked) check();
                }}
                width={Math.max(MIN_BLANK_WIDTH_PX, part.answer.length * CHARACTER_WIDTH_PX + BLANK_EXTRA_PX)}
                status={
                  score && !isRevealed
                    ? isClozeAnswerCorrect(answers[part.slot] ?? "", part.answer, item.language, part.pieces)
                      ? CORRECT_STATUS
                      : WRONG_STATUS
                    : undefined
                }
                autoComplete="off"
                hasSpellCheck={false}
              />
            </div>
          ),
        )}
      </div>
      {score && !isRevealed ? (
        <p role="status" className="text-sm font-medium text-fg">
          {t("score", score)}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          label={t("play")}
          icon={<Icon icon={Volume2} size="sm" />}
          onClick={() => audio.play(PLAY_ONCE)}
        />
        {isOneShot && isLocked ? null : (
          <Button
            variant="primary"
            label={t("check")}
            // Nothing typed is not an answer: it is neither checked nor recorded.
            isDisabled={!hasAnswer || isLocked}
            onClick={check}
          />
        )}
        {isOneShot ? null : (
          <Button
            variant="ghost"
            label={t("reveal")}
            isDisabled={isRevealed}
            onClick={() => setRevealed(true)}
          />
        )}
      </div>
    </div>
  );
}
