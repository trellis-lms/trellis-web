"use client";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { recommendLessons } from "@/entities/learning/personalization/personalization.selectors";
import { RECOMMENDATION_VERSION } from "@/entities/learning/personalization/personalization.constants";
import { LEARNER_NOW } from "@/entities/learning/preview/learnerPreview.constants";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import { formatDateTime } from "@/shared/lib/format";
import { useLearnerPreview } from "../shared/LearnerPreviewContext";
export function LearnerRecommendations({ compact = false }: { compact?: boolean }) {
  const t = useTranslations("learnerJourney"),
    locale = useLocale(),
    preview = useLearnerPreview();
  const recommendations = recommendLessons(
    preview.model,
    preview.persona,
    preview.access,
    preview.personalizationMode,
  );
  return (
    <section className="min-w-0">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{t("recommendations.title")}</h2>
        <Button size="sm" variant="ghost" label={t("plan.title")} href={R.studyPlan} />
      </header>
      {!recommendations.length ? (
        <EmptyState title={t("recommendations.empty")} description={t("recommendations.emptyNote")} />
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {recommendations.slice(0, compact ? 1 : undefined).map((item) => (
            <li key={`${item.courseSlug}:${item.lessonId}`} className="min-w-0 py-4">
              <section className="flex flex-wrap items-center justify-between gap-3">
                <section className="min-w-0">
                  <h3 className="font-medium break-words">{item.title}</h3>
                  <p className="mt-1 text-sm text-fg-muted">{t("minutes", { count: item.minutes })}</p>
                </section>
                <Button size="sm" label={t("openLesson")} href={R.lesson(item.courseSlug, item.lessonId)} />
              </section>
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer font-medium text-fg-brand">
                  {t("recommendations.why")}
                </summary>
                <section className="mt-3 space-y-2 text-fg-muted">
                  <p>{t(`recommendations.reasons.${item.reason}`)}</p>
                  <p>
                    {item.fallback
                      ? t(`recommendations.fallback.${item.fallback}`)
                      : t("recommendations.personalized")}
                  </p>
                  <p>{t("recommendations.confidence")}</p>
                  <p>{t("recommendations.asOf", { date: formatDateTime(LEARNER_NOW, locale) })}</p>
                  <p>{t("recommendations.version", { version: RECOMMENDATION_VERSION })}</p>
                </section>
              </details>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs leading-relaxed text-fg-muted">{t("officialNote")}</p>
    </section>
  );
}
