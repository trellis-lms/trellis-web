"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { Selector } from "@astryxdesign/core/Selector";
import type { ExtraQuestion } from "@/entities/questionBank/questionBank.examText";
import { MathText } from "@/features/learning/shared/math/MathText";

const MIN_POINTS = 0.01;
const MAX_POINTS = 100;
const HUNDREDTHS = 100;

/** Points, place and removal of the questions the exam text cannot write. */
export function ExtraQuestionsEditor({
  extras,
  questionCount,
  onChange,
}: {
  extras: readonly ExtraQuestion[];
  questionCount: number;
  onChange: (extras: ExtraQuestion[]) => void;
}) {
  const t = useTranslations("instructor.live.extra");
  const positions = Array.from({ length: questionCount + 1 }, (_, after) => ({
    value: String(after),
    label: after ? t("after", { number: after }) : t("atStart"),
  }));
  const update = (at: number, changes: Partial<ExtraQuestion>) =>
    onChange(extras.map((extra, index) => (index === at ? { ...extra, ...changes } : extra)));
  const clamp = (points: number) =>
    Math.min(MAX_POINTS, Math.max(MIN_POINTS, Math.round(points * HUNDREDTHS) / HUNDREDTHS));
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-fg">{t("title")}</span>
      <ul className="flex flex-col divide-y divide-border rounded-control border border-border">
        {extras.map((extra, at) => (
          <li key={extra.view.revisionId} className="flex flex-col gap-2 p-3">
            <span className="min-w-0 text-sm wrap-anywhere text-fg">
              <MathText text={extra.view.prompt} />
            </span>
            <div className="grid gap-2 sm:grid-cols-2">
              <NumberInput
                label={t("points")}
                value={extra.points}
                onChange={(points) => update(at, { points: clamp(points) })}
              />
              <Selector
                label={t("position")}
                value={String(Math.min(extra.after ?? questionCount, questionCount))}
                options={positions}
                onChange={(value) => update(at, { after: Number(value), startsSection: false })}
              />
            </div>
            <div>
              <Button
                size="sm"
                variant="ghost"
                label={t("remove")}
                onClick={() => onChange(extras.filter((_, index) => index !== at))}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
