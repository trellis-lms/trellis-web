"use client";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { ArrowLeft } from "@/ui/icons/lucide";
import { LEARNER_ROUND_STATUSES as STATUS } from "@/entities/learning/assessment/learnerRounds.constants";
import { useLearnerRounds } from "./useLearnerRounds";

const Runtime = dynamic(() =>
  import("@/features/learning/shared/assessment/LearnerAssessmentRuntime").then(
    (module) => module.LearnerAssessmentRuntime,
  ),
);

/** One round: when it runs, and the paper itself, done through the same runtime the practice screens use. */
export function AssignmentDetail({ roundId }: { roundId: string }) {
  const t = useTranslations("learnerRounds"),
    locale = useLocale() as Locale,
    { available, rounds } = useLearnerRounds();
  const round = rounds.find((item) => item.id === roundId);
  const back = (
    <span className="self-start">
      <Button
        size="sm"
        variant="ghost"
        icon={<Icon icon={ArrowLeft} size="sm" />}
        label={t("assignments.title")}
        href={LEARNING_ROUTES.assignments}
      />
    </span>
  );
  if (!available || !round)
    return (
      <div className="flex min-w-0 flex-col gap-6">
        {back}
        <EmptyState title={t("detail.notFoundTitle")} description={t("detail.notFoundNote")} />
      </div>
    );
  const at = (iso: string) => formatDateTime(iso, locale);
  const windowText =
    round.opensAt || round.closesAt
      ? t("detail.window", {
          opens: round.opensAt ? at(round.opensAt) : "…",
          closes: round.closesAt ? at(round.closesAt) : "…",
        })
      : t("detail.noWindow");
  return (
    <div className="flex min-w-0 flex-col gap-6">
      {back}
      <header className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <h1 className="text-2xl font-semibold break-words">{round.name}</h1>
          <p className="text-sm text-fg-muted">
            {round.className ? `${round.className} · ` : ""}
            {round.examTitle}
          </p>
          <p className="text-xs text-fg-muted">
            {windowText}
            {round.dueAt ? ` · ${t("round.dueAt", { date: at(round.dueAt) })}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={
              round.status === STATUS.MISSED
                ? "warning"
                : round.status === STATUS.HANDED_IN
                  ? "neutral"
                  : "info"
            }
            label={t(`round.status.${round.status}`)}
          />
          {round.attemptId ? (
            <Button
              variant="secondary"
              label={t("detail.viewResult")}
              href={LEARNING_ROUTES.result(round.attemptId)}
            />
          ) : null}
        </div>
      </header>
      <Runtime roundId={round.id} />
    </div>
  );
}
