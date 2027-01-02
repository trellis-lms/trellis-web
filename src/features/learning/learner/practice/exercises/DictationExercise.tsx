"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { TextArea } from "@astryxdesign/core/TextArea";
import { gradedResult } from "@/entities/learning/videoPractice/exerciseRegistry";
import { EXERCISE_KINDS } from "@/entities/learning/videoPractice/videoPractice.constants";
import type { ExerciseGrading } from "@/entities/learning/videoPractice/videoPractice.types";
import {
  DICTATION_TOKEN_STATES,
  PRACTICE_ANSWER_ERROR_MESSAGES,
  type DictationTokenState,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import { useCheckRequest } from "@/shared/hooks/useCheckRequest";
import { Volume2 } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { LetterKeys } from "../letters/LetterKeys";
import type { ExerciseProps } from "./exercise.types";

const PLAY_ONCE = 1;
type WireState = NonNullable<ExerciseGrading["dictation"]>["tokens"][number]["state"];
const TOKEN_STATES: Record<WireState, DictationTokenState> = {
  CORRECT: DICTATION_TOKEN_STATES.CORRECT,
  WRONG: DICTATION_TOKEN_STATES.WRONG,
  MISSING: DICTATION_TOKEN_STATES.MISSING,
  EXTRA: DICTATION_TOKEN_STATES.EXTRA,
  UNCHECKED: DICTATION_TOKEN_STATES.UNCHECKED,
  ACCENT: DICTATION_TOKEN_STATES.ACCENT,
};
const TOKEN_CLASSES: Record<DictationTokenState, string> = {
  [DICTATION_TOKEN_STATES.CORRECT]: "bg-success-subtle text-fg",
  [DICTATION_TOKEN_STATES.ACCENT]: "bg-warning-subtle text-fg",
  [DICTATION_TOKEN_STATES.WRONG]: "bg-danger-subtle text-fg",
  [DICTATION_TOKEN_STATES.MISSING]: "bg-danger-subtle text-fg",
  [DICTATION_TOKEN_STATES.EXTRA]: "text-fg-muted line-through",
  [DICTATION_TOKEN_STATES.UNCHECKED]: "bg-info-subtle text-fg",
};

/** Type what you hear. The sentence stays hidden until the answer, which marks each word. */
export default function DictationExercise({
  item,
  audio,
  onResult,
  check,
  onRecorded,
  isHintHidden = false,
}: ExerciseProps<"dictation">) {
  const t = useTranslations("videoStudy.dictation");
  const [typed, setTyped] = useState("");
  /** Null once the answer is stored but the server has no marking to repeat. */
  const [reply, setReply] = useState<ExerciseGrading | null | undefined>(undefined);
  const { isChecking, run } = useCheckRequest(typed, PRACTICE_ANSWER_ERROR_MESSAGES);
  const marked = reply?.dictation;
  const tokens = marked?.tokens.map((token) => ({ text: token.text, state: TOKEN_STATES[token.state] }));

  const has = (state: DictationTokenState) => tokens?.some((token) => token.state === state) ?? false;

  async function submit() {
    const grading = await run((request) => check({ kind: "dictation", typed }, request));
    if (grading === undefined) return;
    setReply(grading);
    if (grading) onResult(gradedResult(EXERCISE_KINDS.DICTATION, [typed], grading));
    else onRecorded?.();
  }

  return (
    <div className="flex flex-col gap-4">
      {isHintHidden ? null : <p className="text-sm text-fg-muted">{t("hint")}</p>}
      <div>
        <Button
          variant="secondary"
          label={t("play")}
          icon={<Icon icon={Volume2} size="sm" />}
          onClick={() => audio.play(PLAY_ONCE)}
        />
      </div>
      <LetterKeys language={item.language} isHidden={reply !== undefined}>
        <TextArea
          label={t("answerLabel")}
          value={typed}
          onChange={setTyped}
          rows={3}
          isDisabled={reply !== undefined || isChecking}
          placeholder={t("placeholder")}
          hasSpellCheck={false}
          width="100%"
        />
      </LetterKeys>
      {reply === null ? (
        <p role="status" className="text-sm text-fg-muted">
          {t("recorded")}
        </p>
      ) : marked ? (
        <div className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4" role="status">
          <p className="text-sm font-medium text-fg">{t("accuracy", { percent: marked.accuracy })}</p>
          <p lang={item.language} className="flex flex-wrap gap-x-1 gap-y-1 text-lg leading-relaxed">
            {tokens?.map((token, position) => (
              <span
                key={position}
                className={cn("rounded-control px-1", TOKEN_CLASSES[token.state])}
                title={t(`states.${token.state}`)}
              >
                {token.text}
                <span className="sr-only"> ({t(`states.${token.state}`)})</span>
              </span>
            ))}
          </p>
          <p className="text-xs text-fg-subtle">
            {t("legend")}
            {has(DICTATION_TOKEN_STATES.ACCENT) ? ` ${t("legendAccent")}` : null}
            {has(DICTATION_TOKEN_STATES.UNCHECKED) ? ` ${t("legendUnchecked")}` : null}
          </p>
        </div>
      ) : (
        <div>
          <Button
            variant="primary"
            label={t("check")}
            isDisabled={!typed.trim()}
            isLoading={isChecking}
            onClick={() => void submit()}
          />
        </div>
      )}
    </div>
  );
}
