"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { NotebookPen, Trophy } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

type Props = {
  fixed: number;
  total: number;
  missed: number;
  /** Still wrong in what was being practised, this round's misses included. */
  left: number;
  nextCount: number;
  onRetryMissed: () => void;
  onContinue: () => void;
};

/** What the round came to: how many were fixed, and one clear next step. */
export function PracticeSummary({ fixed, total, missed, left, nextCount, onRetryMissed, onContinue }: Props) {
  const t = useTranslations("mistakes.practice.summary");
  const rows = [
    { key: "fixed", value: fixed, tone: fixed ? "text-success" : "" },
    { key: "missed", value: missed, tone: missed ? "text-danger" : "" },
    { key: "left", value: left, tone: "" },
  ] as const;
  const leadsOn = missed > 0 || nextCount > 0;
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col items-center gap-6 rounded-card px-5 py-10 text-center motion-safe:animate-slide-in md:px-8",
        fixed ? "bg-tint-mint" : "bg-tint-amber",
      )}
    >
      <span
        className={cn(
          "flex size-16 items-center justify-center rounded-card text-on-brand",
          fixed ? "bg-success" : "bg-warning",
        )}
      >
        <Icon icon={fixed ? Trophy : NotebookPen} size="lg" />
      </span>
      <div>
        <h2 className="text-xl font-semibold">{t("title", { fixed, total })}</h2>
        <p className="mt-2 text-sm text-fg-muted">{t(missed ? "missedNote" : "cleanNote")}</p>
      </div>
      <dl className="grid w-full max-w-2xl grid-cols-3 gap-3">
        {rows.map(({ key, value, tone }) => (
          <div key={key} className="flex min-w-0 flex-col-reverse justify-end rounded-control bg-surface p-3">
            <dt className="mt-1 text-xs text-fg-muted">{t(key)}</dt>
            <dd className={cn("text-2xl font-semibold tabular-nums", tone)}>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap justify-center gap-2">
        {missed ? (
          <Button variant="primary" label={t("retryMissed", { count: missed })} onClick={onRetryMissed} />
        ) : null}
        {nextCount ? (
          <Button
            variant={missed ? "secondary" : "primary"}
            label={t("continue", { count: nextCount })}
            onClick={onContinue}
          />
        ) : null}
        <Button
          variant={leadsOn ? "secondary" : "primary"}
          label={t("back")}
          href={LEARNING_ROUTES.mistakes}
        />
      </div>
    </section>
  );
}
