"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { TextInput } from "@astryxdesign/core/TextInput";
import { gradeExercise } from "@/entities/learning/videoPractice/exerciseRegistry";
import { isAccentSlip } from "@/entities/learning/answerText/answerAlignment";
import { isClozeAnswerCorrect } from "@/entities/learning/videoStudy/videoStudy.cloze";
import { Volume2 } from "@/ui/icons/lucide";
import { LetterKeys } from "../letters/LetterKeys";
import type { ExerciseProps } from "./exercise.types";

const PLAY_ONCE = 1;
const CORRECT_STATUS = { type: "success" } as const;
const ACCENT_STATUS = { type: "warning" } as const;
const WRONG_STATUS = { type: "error" } as const;
const CHARACTER_WIDTH_PX = 12;
/** Chinese, Japanese and Korean characters are drawn one em wide, more than a Latin letter. */
const WIDE_CHARACTER_WIDTH_PX = 17;
const WIDE_CHARACTER = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Hangul}\u3000-\u30FF\uFF00-\uFF60]/u;
/** Room for the padding and the right or wrong mark, kept from the start so checking moves nothing. */
const BLANK_EXTRA_PX = 56;
const MIN_BLANK_WIDTH_PX = 112;

const blankWidth = (answer: string) =>
  Math.max(
    MIN_BLANK_WIDTH_PX,
    Array.from(answer).reduce(
      (sum, character) =>
        sum + (WIDE_CHARACTER.test(character) ? WIDE_CHARACTER_WIDTH_PX : CHARACTER_WIDTH_PX),
      BLANK_EXTRA_PX,
    ),
  );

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

  const accentSlips = new Set(
    score && !isRevealed
      ? blanks
          .filter((blank) => isAccentSlip(answers[blank.slot] ?? "", blank.answer, item.language))
          .map((blank) => blank.slot)
      : [],
  );

  function statusOf(blank: (typeof blanks)[number]) {
    if (!score || isRevealed) return undefined;
    if (isClozeAnswerCorrect(answers[blank.slot] ?? "", blank.answer, item.language, blank.pieces)) {
      return CORRECT_STATUS;
    }
    return accentSlips.has(blank.slot) ? ACCENT_STATUS : WRONG_STATUS;
  }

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
      <LetterKeys language={item.language} isHidden={isLocked}>
        <div lang={item.language} className="text-xl leading-loose text-fg">
          {item.parts.map((part, position) =>
            part.kind === "text" ? (
              <span key={position}>{part.text}</span>
            ) : (
              <div key={position} className="mx-1 inline-block max-w-full align-middle">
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
                  width={blankWidth(part.answer)}
                  status={statusOf(part)}
                  autoComplete="off"
                  hasSpellCheck={false}
                />
              </div>
            ),
          )}
        </div>
      </LetterKeys>
      {score && !isRevealed ? (
        <div role="status" className="text-sm text-fg">
          <p className="font-medium">{t("score", score)}</p>
          {accentSlips.size ? <p>{t("accentSlips", { count: accentSlips.size })}</p> : null}
        </div>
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
