"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { TextInput } from "@astryxdesign/core/TextInput";
import { gradedResult } from "@/entities/learning/videoPractice/exerciseRegistry";
import { EXERCISE_KINDS } from "@/entities/learning/videoPractice/videoPractice.constants";
import type { ExerciseGrading } from "@/entities/learning/videoPractice/videoPractice.types";
import { PRACTICE_ANSWER_ERROR_MESSAGES } from "@/entities/learning/videoStudy/videoStudy.constants";
import { useCheckRequest } from "@/shared/hooks/useCheckRequest";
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
  check,
  onRecorded,
  isOneShot = false,
  isHintHidden = false,
}: ExerciseProps<"cloze">) {
  const t = useTranslations("videoStudy.cloze");
  const [answers, setAnswers] = useState<Record<number, string>>({});
  /** Null once the answer is stored but the server has no marking to repeat. */
  const [reply, setReply] = useState<ExerciseGrading | null | undefined>(undefined);
  const [isRevealed, setRevealed] = useState(false);
  const blanks = item.parts.flatMap((part) => (part.kind === "blank" ? [part] : []));
  const typed = blanks.map((blank) => answers[blank.slot] ?? "");
  const { isChecking, run, cancel } = useCheckRequest(JSON.stringify(typed), PRACTICE_ANSWER_ERROR_MESSAGES);
  const hasAnswer = typed.some((answer) => answer.trim().length > 0);
  const isLocked = isRevealed || isChecking || (isOneShot && reply !== undefined);
  const marks = isRevealed ? undefined : reply?.blanks;
  const missed = marks?.filter((mark) => !mark.correct) ?? [];
  const accentSlips = missed.filter((mark) => mark.accentSlip).length;

  function statusOf(slot: number) {
    const mark = marks?.find((candidate) => candidate.position === slot);
    if (!mark) return undefined;
    if (mark.correct) return CORRECT_STATUS;
    return mark.accentSlip ? ACCENT_STATUS : WRONG_STATUS;
  }

  async function submit() {
    const sent = blanks.map(({ start, end, slot }) => ({ start, end, typed: answers[slot] ?? "" }));
    const grading = await run((request) => check({ kind: "cloze", blanks: sent }, request));
    if (grading === undefined) return;
    setReply(grading);
    if (grading) onResult(gradedResult(EXERCISE_KINDS.CLOZE, typed, grading));
    else onRecorded?.();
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
                    setReply(undefined);
                  }}
                  onEnter={() => {
                    if (hasAnswer && !isLocked) void submit();
                  }}
                  width={blankWidth(part.answer)}
                  status={statusOf(part.slot)}
                  autoComplete="off"
                  hasSpellCheck={false}
                />
              </div>
            ),
          )}
        </div>
      </LetterKeys>
      {reply && !isRevealed ? (
        <div role="status" className="text-sm text-fg">
          <p className="font-medium">
            {t("score", { correct: reply.correctCount, total: reply.totalCount })}
          </p>
          {accentSlips ? <p>{t("accentSlips", { count: accentSlips })}</p> : null}
          {missed.map((mark) => (
            <p key={mark.position} lang={item.language}>
              {t("expected", { number: mark.position + 1, expected: mark.expected })}
            </p>
          ))}
        </div>
      ) : reply === null ? (
        <p role="status" className="text-sm text-fg-muted">
          {t("recorded")}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          label={t("play")}
          icon={<Icon icon={Volume2} size="sm" />}
          onClick={() => audio.play(PLAY_ONCE)}
        />
        {isOneShot && (isRevealed || reply !== undefined) ? null : (
          <Button
            variant="primary"
            label={t("check")}
            // Nothing typed is not an answer: it is neither checked nor recorded.
            isDisabled={!hasAnswer || isRevealed || (isOneShot && reply !== undefined)}
            isLoading={isChecking}
            onClick={() => void submit()}
          />
        )}
        {isOneShot ? null : (
          <Button
            variant="ghost"
            label={t("reveal")}
            isDisabled={isRevealed}
            onClick={() => {
              cancel();
              setRevealed(true);
            }}
          />
        )}
      </div>
    </div>
  );
}
