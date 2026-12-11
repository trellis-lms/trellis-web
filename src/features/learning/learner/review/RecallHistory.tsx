"use client";
import { useLocale, useTranslations } from "next-intl";
import { LEARNER_IDENTITIES } from "@/entities/learning/preview/learnerPreview.constants";
import { formatDateTime } from "@/shared/lib/format";
import { useLearnerPreview } from "../shared/LearnerPreviewContext";
export function RecallHistory() {
  const t = useTranslations("learnerReview"),
    locale = useLocale(),
    preview = useLearnerPreview();
  const logs = preview.model.recallLog.filter(
    (item) => item.ownerId === LEARNER_IDENTITIES[preview.persona].id,
  );
  return (
    <details className="overflow-hidden rounded-card border border-border bg-surface">
      <summary className="cursor-pointer bg-canvas p-4 text-sm font-medium">{t("history")}</summary>
      {logs.length ? (
        <ol className="divide-y divide-border">
          {logs.map((item) => (
            <li key={item.id} className="space-y-1 p-4">
              <p className="text-sm font-medium">{item.term}</p>
              <p className="text-sm text-fg-muted">{t(`ratings.${item.rating}`)}</p>
              <p className="text-xs text-fg-muted">
                {t("recordedAt", { date: formatDateTime(item.reviewedAt, locale) })}
              </p>
              <p className="text-xs text-fg-muted">
                {t("nextDue", { date: formatDateTime(item.dueAt, locale) })}
              </p>
              <details className="pt-2 text-xs text-fg-subtle">
                <summary className="cursor-pointer">{t("scheduleDetails")}</summary>
                <p className="mt-2 break-all">{t("version", { version: item.algorithmVersion })}</p>
              </details>
            </li>
          ))}
        </ol>
      ) : (
        <p className="p-4 text-sm text-fg-muted">{t("noHistory")}</p>
      )}
    </details>
  );
}
