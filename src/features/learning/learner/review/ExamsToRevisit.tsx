"use client";
import { useReturnLink } from "@/features/learning/hooks/useReturnLink";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { ChevronRight, FileText } from "@/ui/icons/lucide";
import { LEARNER_RESULT_STATUSES as RESULT } from "@/entities/learning/assessment/learnerRounds.constants";
import { scoreTone } from "@/features/learning/shared/scoreTone";
import { useLearnerRounds } from "../assignments/useLearnerRounds";

const SHOWN = 4;

/** Released papers, lowest share first: the ones most worth reading the feedback of again. */
export function ExamsToRevisit() {
  const t = useTranslations("learnerReview.exams"),
    tResults = useTranslations("learnerRounds.results"),
    locale = useLocale() as Locale,
    { available, results } = useLearnerRounds();
  const linkBack = useReturnLink();
  const released = results
    .flatMap((item) =>
      item.isCounted && item.status === RESULT.RELEASED && item.score !== undefined && item.maximum
        ? [{ ...item, score: item.score, maximum: item.maximum }]
        : [],
    )
    .sort((a, b) => a.score / a.maximum - b.score / b.maximum);
  if (!available || !released.length) return null;
  return (
    <section className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">{t("title")}</h2>
          <p className="mt-1 text-sm text-fg-muted">{t("note")}</p>
        </div>
        <Button size="sm" variant="ghost" label={t("all")} href={LEARNING_ROUTES.results} />
      </div>
      <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
        {released.slice(0, SHOWN).map((item) => (
          <li key={item.attemptId}>
            <Link
              href={linkBack(LEARNING_ROUTES.result(item.attemptId))}
              className="flex min-w-0 items-center gap-3 px-4 py-3 transition-colors duration-fast hover:bg-surface-hover"
            >
              <Icon icon={FileText} size="sm" color="secondary" />
              <span className="min-w-0 flex-1">
                <span className="block font-medium break-words">{item.name}</span>
                <span className="block text-xs text-fg-muted">
                  {tResults("handedInAt", { date: formatDateTime(item.submittedAt, locale) })}
                </span>
              </span>
              <span className={`shrink-0 text-sm font-semibold ${scoreTone(item.score, item.maximum)}`}>
                {tResults("score", { score: item.score, maximum: item.maximum })}
              </span>
              <Icon icon={ChevronRight} size="sm" color="secondary" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
