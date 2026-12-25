"use client";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import type { LearnerHomeResult } from "@/entities/learning/home/home.types";
import { useReturnLink } from "@/features/learning/hooks/useReturnLink";
import { PaperScore } from "@/features/learning/shared/PaperScore";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { formatDateTime } from "@/shared/lib/format";

/** The latest hand-ins, each with its score once the teacher releases it. */
export function HomeResults({ results }: { results: readonly LearnerHomeResult[] }) {
  const t = useTranslations("learnerClasses.home"),
    locale = useLocale() as Locale;
  const linkBack = useReturnLink();
  return (
    <ul className="grid min-w-0 gap-3 sm:grid-cols-2">
      {results.map((result) => (
        <li key={result.attemptId} className="min-w-0">
          <Link
            href={linkBack(LEARNING_ROUTES.result(result.attemptId))}
            className="flex h-full min-w-0 flex-col gap-2 rounded-card border border-border bg-surface p-4 transition-colors duration-fast hover:border-border-strong"
          >
            <span className="flex items-start justify-between gap-3">
              <span className="min-w-0">
                <span className="block font-semibold break-words">{result.name}</span>
                <span className="block text-xs text-fg-muted">
                  {result.className ? `${result.className} · ` : ""}
                  {formatDateTime(result.submittedAt, locale)}
                </span>
              </span>
              {result.score !== undefined && result.maxScore !== undefined ? (
                <PaperScore score={result.score} maximum={result.maxScore} className="shrink-0 text-xl" />
              ) : (
                <span className="shrink-0 rounded-control bg-warning-subtle px-2 py-1 text-xs">
                  {t("waiting")}
                </span>
              )}
            </span>
            {result.late ? (
              <span className="self-start">
                <Badge variant="warning" label={t("late")} />
              </span>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
