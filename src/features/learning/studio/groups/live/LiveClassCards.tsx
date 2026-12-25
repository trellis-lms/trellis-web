"use client";
import { useLocale, useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useClassCardFigures } from "@/entities/videoLessons/videoLessons.queries";
import type { ClassCardFiguresDto } from "@/entities/videoLessons/videoLessons.types";
import type { Locale } from "@/i18n/routing";
import { getApiErrorMessage } from "@/shared/api/errors";
import { formatNumber } from "@/shared/lib/format";
import { ErrorState } from "@/ui/feedback/ErrorState";

const FIGURES_HEIGHT = 48;

/** How the class keeps up with the cards of its video lessons: totals only, never one student's. */
export function LiveClassCards({ classId }: { classId: string }) {
  const t = useTranslations("videoLessons.classCards"),
    tLive = useTranslations("videoLessons.live"),
    tRoot = useTranslations();
  const figures = useClassCardFigures(classId);
  return (
    <section className="min-w-0 space-y-3">
      <h2 className="text-lg font-semibold">{t("title")}</h2>
      {figures.isPending ? (
        <div role="status" aria-label={tLive("loading")}>
          <Skeleton height={FIGURES_HEIGHT} />
        </div>
      ) : figures.isError ? (
        <ErrorState
          title={tLive("loadFailed")}
          description={getApiErrorMessage(figures.error, tRoot)}
          retryLabel={tLive("retry")}
          onRetry={() => void figures.refetch()}
        />
      ) : figures.data.groupTooSmall ? (
        <p className="rounded-card border border-dashed border-border p-5 text-sm text-fg-muted">
          {t("tooSmall", { count: figures.data.minimumStudents })}
        </p>
      ) : (
        <Figures figures={figures.data} />
      )}
    </section>
  );
}

function Figures({ figures }: { figures: ClassCardFiguresDto }) {
  const t = useTranslations("videoLessons.classCards"),
    locale = useLocale() as Locale;
  const students = figures.students ?? 0;
  const stats = [
    { key: "due", value: formatNumber(figures.cardsDue ?? 0, locale) },
    { key: "active", value: t("activeOf", { count: figures.activeStudents ?? 0, total: students }) },
    { key: "retention", value: figures.retention ? t(`retentions.${figures.retention}`) : t("noRetention") },
  ] as const;
  return (
    <>
      <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
        {stats.map((stat) => (
          <div key={stat.key} className="flex items-baseline gap-2">
            <dt className="text-fg-muted">{t(stat.key)}</dt>
            <dd className="font-semibold tabular-nums">{stat.value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-fg-muted">{t("note", { count: students })}</p>
    </>
  );
}
