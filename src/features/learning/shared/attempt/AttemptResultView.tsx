"use client";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { RESULT_STATUS } from "@/entities/examAttempts/examAttempts.constants";
import { RESULT_PARTS, shutPartsOf } from "@/entities/examAttempts/examAttempts.result";
import type { AttemptResult } from "@/entities/examAttempts/examAttempts.types";
import { PaperScore } from "@/features/learning/shared/PaperScore";
import type { Locale } from "@/i18n/routing";
import { formatDateTime, formatList } from "@/shared/lib/format";
import { LiveResultQuestions, ResultBoard } from "./LiveResultQuestions";
import { ResultWaiting } from "./ResultWaiting";

/** A handed-in paper as far as its taker may read it now: waiting, or the parts that are open. */
export function AttemptResultView({
  result,
  sectionTitle,
  heldKey,
}: {
  result: AttemptResult;
  /** Where the result is a part of a page that already names the exam. */
  sectionTitle?: string;
  /** Set while the key is held because the exam still runs; `closesAt` where the exam has an end. */
  heldKey?: { closesAt: string | undefined } | undefined;
}) {
  const t = useTranslations("learnerRounds.result"),
    tResults = useTranslations("learnerRounds.results"),
    tAttempt = useTranslations("examRounds.attempt"),
    locale = useLocale() as Locale;
  const isReleased = result.status === RESULT_STATUS.RELEASED;
  const shut = isReleased ? shutPartsOf(result) : [];
  const score =
    result.score !== undefined && result.maxScore !== undefined ? (
      <>
        <span className="block text-xs text-fg-muted">{t("score")}</span>
        <PaperScore score={result.score} maximum={result.maxScore} className="text-xl" hasPoints />
      </>
    ) : null;
  // A paper still being marked has sections too, where the round shows right and wrong meanwhile.
  const sections = result.sections ?? [];
  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_18rem] xl:items-start">
      <header className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          {sectionTitle ? (
            <h2 className="text-lg font-semibold">{sectionTitle}</h2>
          ) : (
            <>
              <h1 className="text-2xl font-semibold break-words">{result.name}</h1>
              {result.title === result.name ? null : (
                <p className="text-sm break-words text-fg-muted">{result.title}</p>
              )}
            </>
          )}
          <p className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
            {t("handedInAt", { date: formatDateTime(result.handedInAt, locale) })}
            {result.late ? <Badge variant="warning" label={tResults("late")} /> : null}
          </p>
          <p className="text-xs text-fg-muted">{tAttempt(`kinds.${result.handInKind}`)}</p>
        </div>
        {score ? <p className="shrink-0 sm:text-right xl:hidden">{score}</p> : null}
      </header>
      <aside className="min-w-0 space-y-4 xl:sticky xl:top-20 xl:col-start-2 xl:row-span-2 xl:row-start-1">
        {score ? (
          <p className="hidden rounded-card border border-border bg-surface p-5 xl:block">{score}</p>
        ) : null}
        <ResultBoard sections={sections} />
      </aside>
      <div className="flex min-w-0 flex-col gap-4 xl:col-start-1">
        {isReleased ? (
          <>
            {shut.length ? (
              <p className="rounded-control bg-info-subtle p-3 text-sm">
                {t("shutParts", {
                  parts: formatList(
                    shut.map((part) => t(`parts.${part}`)),
                    locale,
                  ),
                })}
                {heldKey && shut.includes(RESULT_PARTS.ANSWERS)
                  ? ` ${
                      heldKey.closesAt
                        ? t("keyAfterCloseOn", { date: formatDateTime(heldKey.closesAt, locale) })
                        : t("keyAfterClose")
                    }`
                  : null}
              </p>
            ) : null}
          </>
        ) : (
          <ResultWaiting isMarking={sections.length > 0} />
        )}
        {sections.length ? <LiveResultQuestions sections={sections} /> : null}
      </div>
    </div>
  );
}
