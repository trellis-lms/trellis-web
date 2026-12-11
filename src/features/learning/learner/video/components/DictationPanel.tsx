"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { TextArea } from "@astryxdesign/core/TextArea";
import {
  DICTATION_TOKEN_STATES,
  type DictationTokenState,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import { compareDictation } from "@/entities/learning/videoStudy/videoStudy.dictation";
import type { DictationResult, TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { ChevronRight, Volume2 } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import type { PlayerRange } from "../hooks/useYouTubePlayer";

const TOKEN_CLASSES: Record<DictationTokenState, string> = {
  [DICTATION_TOKEN_STATES.CORRECT]: "bg-success-subtle text-fg",
  [DICTATION_TOKEN_STATES.WRONG]: "bg-danger-subtle text-fg",
  [DICTATION_TOKEN_STATES.MISSING]: "bg-danger-subtle text-fg",
  [DICTATION_TOKEN_STATES.EXTRA]: "text-fg-muted line-through",
};

export type DictationPanelProps = {
  segment: TranscriptSegment | undefined;
  language: string;
  hasNext: boolean;
  onPlayRange: (range: PlayerRange) => void;
  /** Called on "Answer" with the score and what was typed; the page records it. */
  onChecked: (accuracy: number, typed: string) => void;
  onNext: () => void;
};

/** Type what you hear. The sentence stays hidden until Check, which marks each word. Remount per sentence (a `key`) to reset. */
export function DictationPanel({
  segment,
  language,
  hasNext,
  onPlayRange,
  onChecked,
  onNext,
}: DictationPanelProps) {
  const t = useTranslations("videoStudy.dictation");
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<DictationResult | undefined>(undefined);

  if (!segment) return <p className="text-sm text-fg-muted">{t("noSentence")}</p>;

  function check() {
    if (!segment) return;
    const next = compareDictation(typed, segment.text, language);
    setResult(next);
    onChecked(next.accuracy, typed);
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-fg-muted">{t("hint")}</p>
      <div>
        <Button
          variant="secondary"
          label={t("play")}
          icon={<Icon icon={Volume2} size="sm" />}
          onClick={() => onPlayRange({ startMs: segment.startMs, endMs: segment.endMs, plays: 1 })}
        />
      </div>
      <TextArea
        label={t("answerLabel")}
        value={typed}
        onChange={setTyped}
        rows={3}
        isDisabled={result !== undefined}
        placeholder={t("placeholder")}
        hasSpellCheck={false}
        width="100%"
      />
      {result ? (
        <div className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4" role="status">
          <p className="text-sm font-medium text-fg">{t("accuracy", { percent: result.accuracy })}</p>
          <p className="flex flex-wrap gap-x-1 gap-y-1 text-lg leading-relaxed">
            {result.tokens.map((token, position) => (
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
          <p className="text-xs text-fg-subtle">{t("legend")}</p>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          label={t("check")}
          isDisabled={result !== undefined || !typed.trim()}
          onClick={check}
        />
        <Button
          variant="secondary"
          label={t("next")}
          icon={<Icon icon={ChevronRight} size="sm" />}
          isDisabled={!hasNext}
          onClick={onNext}
        />
      </div>
    </div>
  );
}
