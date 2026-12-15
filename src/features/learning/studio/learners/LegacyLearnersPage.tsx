"use client";

import { useDateLabel } from "@/features/learning/hooks/useDateLabel";
import { MessageSquare, TriangleAlert, Users } from "@/ui/icons/lucide";
import { useTranslations } from "next-intl";
import { LEARNERS } from "@/entities/learning/teaching/teaching.fixtures";
import type { LearnerRow } from "@/entities/learning/teaching/teaching.types";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { SHORT_DATE } from "../../shared/learning.format";
import { AT_RISK_TONE } from "../../shared/learning.tones";
import { PageHeading } from "../../shell/PageHeading";

export function LegacyLearnersPage() {
  const t = useTranslations("learning.learnersPage");
  const learners = LEARNERS;

  return (
    <div className="flex flex-col gap-4">
      <PageHeading title={t("title")} description={t("description")} />

      {learners.length === 0 ? (
        <EmptyState
          icon={<Icon icon={Users} size="lg" />}
          title={t("emptyTitle")}
          description={t("emptyDescription")}
        />
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {learners.map((learner) => (
              <li key={learner.id}>
                <LearnerCard learner={learner} />
              </li>
            ))}
          </ul>
          {/* A flag is a prompt for a human, never a decision about the learner (FR-044). */}
          <p className="text-xs text-fg-subtle">{t("atRiskNote")}</p>
        </>
      )}
    </div>
  );
}

function LearnerCard({ learner }: { learner: LearnerRow }) {
  const t = useTranslations("learning.learnersPage");
  const dateLabel = useDateLabel();
  return (
    <article className="flex flex-wrap items-center gap-4 rounded-card border border-border bg-surface p-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-sunken text-sm font-medium text-fg">
        {learner.initials}
      </span>
      <div className="min-w-0 flex-1 basis-64">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold text-fg">{learner.name}</h2>
          {learner.isAtRisk ? (
            <Badge
              variant={AT_RISK_TONE}
              icon={<Icon icon={TriangleAlert} size="xsm" />}
              label={t("atRisk")}
            />
          ) : null}
        </div>
        <p className="mt-0.5 text-xs text-fg-muted">{learner.courseTitle}</p>
        <div className="mt-2 flex items-center gap-2">
          <ProgressBar isLabelHidden value={learner.percentComplete} label={t("progress")} />
          <span className="shrink-0 text-xs text-fg-muted">{learner.percentComplete}%</span>
        </div>
      </div>
      <div className="flex flex-col items-end gap-2">
        <span className="text-xs text-fg-subtle">
          {t("lastActive", { date: dateLabel(learner.lastActivityAt, SHORT_DATE) })}
        </span>
        <Button
          variant="secondary"
          size="sm"
          icon={<Icon icon={MessageSquare} size="sm" />}
          label={t("message")}
        />
      </div>
    </article>
  );
}
