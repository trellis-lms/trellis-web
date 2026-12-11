"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { TextInput } from "@astryxdesign/core/TextInput";
import { buildCloze, isClozeAnswerCorrect } from "@/entities/learning/videoStudy/videoStudy.cloze";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { ChevronRight, Volume2 } from "@/ui/icons/lucide";
import type { PlayerRange } from "../hooks/useYouTubePlayer";

const CORRECT_STATUS = { type: "success" } as const;
const WRONG_STATUS = { type: "error" } as const;
const CHARACTER_WIDTH_PX = 12;
const MIN_BLANK_WIDTH_PX = 72;

export type ClozePanelProps = {
  segment: TranscriptSegment | undefined;
  language: string;
  hasNext: boolean;
  onPlayRange: (range: PlayerRange) => void;
  onNext: () => void;
  /** How many words to hide; the drill hides up to three, a saved-sentence lesson one. */
  maxBlanks?: number;
  /** Called on every "Answer" press with what was typed; the page records it. */
  onAnswered?: (answer: { answers: string[]; correctCount: number; totalCount: number }) => void;
};

/** Fill in the hidden words. Which words hide is fixed by rule (`buildCloze`), so a sentence always reads the same. */
export function ClozePanel({
  segment,
  language,
  hasNext,
  onPlayRange,
  onNext,
  maxBlanks,
  onAnswered,
}: ClozePanelProps) {
  const t = useTranslations("videoStudy.cloze");
  const parts = useMemo(
    () => (segment ? buildCloze(segment.text, language, maxBlanks) : []),
    [segment, language, maxBlanks],
  );
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [isChecked, setChecked] = useState(false);
  const [isRevealed, setRevealed] = useState(false);

  if (!segment) return <p className="text-sm text-fg-muted">{t("noSentence")}</p>;
  const blanks = parts.flatMap((part) => (part.kind === "blank" ? [part] : []));
  const correct = blanks.filter((blank) =>
    isClozeAnswerCorrect(answers[blank.slot] ?? "", blank.answer),
  ).length;
  const hasAnswer = blanks.some((blank) => (answers[blank.slot] ?? "").trim().length > 0);

  function answer() {
    setChecked(true);
    onAnswered?.({
      answers: blanks.map((blank) => answers[blank.slot] ?? ""),
      correctCount: correct,
      totalCount: blanks.length,
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-fg-muted">{t("hint")}</p>
      {blanks.length === 0 ? (
        <p className="text-sm text-fg-muted">{t("noBlanks")}</p>
      ) : (
        <div className="text-xl leading-loose text-fg">
          {parts.map((part, position) =>
            part.kind === "text" ? (
              <span key={position}>{part.text}</span>
            ) : (
              <div key={position} className="mx-1 inline-block align-middle">
                <TextInput
                  label={t("blankLabel", { number: part.slot + 1 })}
                  isLabelHidden
                  size="sm"
                  value={isRevealed ? part.answer : (answers[part.slot] ?? "")}
                  isReadOnly={isRevealed}
                  onChange={(value) => {
                    setAnswers((current) => ({ ...current, [part.slot]: value }));
                    setChecked(false);
                  }}
                  width={Math.max(MIN_BLANK_WIDTH_PX, part.answer.length * CHARACTER_WIDTH_PX)}
                  status={
                    isChecked && !isRevealed
                      ? isClozeAnswerCorrect(answers[part.slot] ?? "", part.answer)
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
      )}
      {isChecked && !isRevealed ? (
        <p role="status" className="text-sm font-medium text-fg">
          {t("score", { correct, total: blanks.length })}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          label={t("play")}
          icon={<Icon icon={Volume2} size="sm" />}
          onClick={() => onPlayRange({ startMs: segment.startMs, endMs: segment.endMs, plays: 1 })}
        />
        <Button
          variant="primary"
          label={t("check")}
          // Nothing typed is not an answer: it is neither checked nor recorded.
          isDisabled={blanks.length === 0 || !hasAnswer || isRevealed}
          onClick={answer}
        />
        <Button
          variant="secondary"
          label={t("reveal")}
          isDisabled={blanks.length === 0}
          onClick={() => setRevealed(true)}
        />
        <Button
          variant="ghost"
          label={t("next")}
          icon={<Icon icon={ChevronRight} size="sm" />}
          isDisabled={!hasNext}
          onClick={onNext}
        />
      </div>
    </div>
  );
}
