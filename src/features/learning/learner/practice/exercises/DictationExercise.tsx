"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { TextArea } from "@astryxdesign/core/TextArea";
import { gradeExercise } from "@/entities/learning/videoPractice/exerciseRegistry";
import {
  DICTATION_TOKEN_STATES,
  type DictationTokenState,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import { compareDictation } from "@/entities/learning/videoStudy/videoStudy.dictation";
import type { DictationResult } from "@/entities/learning/videoStudy/videoStudy.types";
import { Volume2 } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { LetterKeys } from "../letters/LetterKeys";
import type { ExerciseProps } from "./exercise.types";

const PLAY_ONCE = 1;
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
  isHintHidden = false,
}: ExerciseProps<"dictation">) {
  const t = useTranslations("videoStudy.dictation");
  const [typed, setTyped] = useState("");
  const [marked, setMarked] = useState<DictationResult | undefined>(undefined);

  const has = (state: DictationTokenState) => marked?.tokens.some((token) => token.state === state) ?? false;

  function check() {
    setMarked(compareDictation(typed, item.target, item.language, item.pieces));
    onResult(gradeExercise(item, { typed: [typed], selfRating: null }));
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
      <LetterKeys language={item.language} isHidden={marked !== undefined}>
        <TextArea
          label={t("answerLabel")}
          value={typed}
          onChange={setTyped}
          rows={3}
          isDisabled={marked !== undefined}
          placeholder={t("placeholder")}
          hasSpellCheck={false}
          width="100%"
        />
      </LetterKeys>
      {marked ? (
        <div className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4" role="status">
          <p className="text-sm font-medium text-fg">{t("accuracy", { percent: marked.accuracy })}</p>
          <p lang={item.language} className="flex flex-wrap gap-x-1 gap-y-1 text-lg leading-relaxed">
            {marked.tokens.map((token, position) => (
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
          <Button variant="primary" label={t("check")} isDisabled={!typed.trim()} onClick={check} />
        </div>
      )}
    </div>
  );
}
