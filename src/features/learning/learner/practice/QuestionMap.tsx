"use client";

import { MathText } from "@/features/learning/shared/math/MathText";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { QUESTION_STATES } from "@/entities/learning/selfStudy/selfStudy.constants";
import type { QuestionState, SelfStudyProgress } from "@/entities/learning/selfStudy/selfStudy.types";
import { RotateCcw } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

const WEAK_SHOWN = 4;

/** Each state's tile colour; the legend repeats it with a count, so colour is never the only cue. */
const STATE_LOOK: Record<QuestionState, string> = {
  [QUESTION_STATES.KNOWN]: "bg-success text-on-brand",
  [QUESTION_STATES.MISSED]: "bg-danger text-on-danger",
  [QUESTION_STATES.NEW]: "bg-surface-sunken text-fg-muted",
};
/** The name each state has in the messages. */
const STATE_KEYS = {
  [QUESTION_STATES.KNOWN]: "known",
  [QUESTION_STATES.MISSED]: "missed",
  [QUESTION_STATES.NEW]: "new",
} as const;
const STATE_ORDER: readonly QuestionState[] = [
  QUESTION_STATES.KNOWN,
  QUESTION_STATES.MISSED,
  QUESTION_STATES.NEW,
];

/**
 * Every question of the set as one numbered tile coloured by where it stands. A tile opens that
 * question alone; the button opens every one not known yet; the questions missed most are named below.
 */
export function QuestionMap({
  progress,
  onPractise,
}: {
  progress: SelfStudyProgress;
  onPractise: (prompts: readonly string[]) => void;
}) {
  const t = useTranslations("selfStudy.progress");
  const unknown = progress.questions.filter((item) => item.state !== QUESTION_STATES.KNOWN);
  return (
    <aside className="flex min-w-0 flex-col gap-4">
      <section className="flex flex-col gap-4 rounded-card border border-border bg-surface p-4">
        <span className="flex flex-col gap-1">
          <h2 className="text-base font-semibold text-fg">{t("mapTitle")}</h2>
          <p className="text-xs text-fg-muted">{t("mapNote")}</p>
        </span>
        <ol className="grid grid-cols-6 gap-2">
          {progress.questions.map((item, index) => (
            <li key={item.id}>
              <button
                type="button"
                title={item.prompt}
                aria-label={t("tileLabel", {
                  number: index + 1,
                  state: STATE_KEYS[item.state],
                  prompt: item.prompt,
                })}
                onClick={() => onPractise([item.prompt])}
                className={cn(
                  "flex aspect-square w-full items-center justify-center rounded-control text-sm font-semibold tabular-nums transition-transform duration-fast hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  STATE_LOOK[item.state],
                )}
              >
                {index + 1}
              </button>
            </li>
          ))}
        </ol>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-fg-muted">
          {STATE_ORDER.map((state) => (
            <li key={state} className="flex items-center gap-1.5">
              <span className={cn("size-2.5 rounded-full", STATE_LOOK[state])} />
              {t(`states.${STATE_KEYS[state]}`, {
                count: progress.questions.filter((item) => item.state === state).length,
              })}
            </li>
          ))}
        </ul>
        <Button
          size="sm"
          variant="primary"
          label={unknown.length ? t("practiseUnknown", { count: unknown.length }) : t("practiseAll")}
          icon={<Icon icon={RotateCcw} size="sm" />}
          onClick={() => onPractise(unknown.length ? unknown.map((item) => item.prompt) : [])}
        />
      </section>

      <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
        <h2 className="text-base font-semibold text-fg">{t("weak")}</h2>
        {progress.weak.length ? (
          <ul className="flex flex-col divide-y divide-border">
            {progress.weak.slice(0, WEAK_SHOWN).map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onPractise([item.prompt])}
                  className="flex w-full min-w-0 items-start justify-between gap-3 py-2 text-left hover:text-fg-brand"
                >
                  <span className="min-w-0 text-sm break-words">
                    <MathText text={item.prompt} />
                  </span>
                  <span className="shrink-0 text-xs font-medium text-danger">
                    {t("misses", { count: item.misses })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-fg-muted">{t("weakNone")}</p>
        )}
      </section>
    </aside>
  );
}
