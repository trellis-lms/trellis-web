"use client";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { RESULT_STATUS } from "@/entities/examAttempts/examAttempts.constants";
import type { AssignmentItem } from "@/entities/examRounds/examRounds.types";
import { PaperScore } from "@/features/learning/shared/PaperScore";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";

/** When and how the last paper was handed in, its score once open, and the way to its result page. */
export function LastHandIn({
  item,
  resultHref,
}: {
  item: AssignmentItem;
  /** Where the open result is; without it the page shows the result itself. */
  resultHref?: (attemptId: string) => string;
}) {
  const t = useTranslations("examRounds.attempt"),
    locale = useLocale() as Locale;
  const isReleased = item.resultStatus === RESULT_STATUS.RELEASED;
  // A waiting paper has a result page too: it shows what is already marked.
  const attemptId = isReleased ? item.resultAttemptId : item.lastHandedInAttemptId;
  return (
    <div className="space-y-1">
      <p className="text-base font-semibold">{t("handedInTitle")}</p>
      {item.lastHandedInAt ? (
        <p className="text-sm">
          {t("handedInWhen", { date: formatDateTime(item.lastHandedInAt, locale) })}
          {item.lastHandInKind ? <span className="ml-1">{t(`kinds.${item.lastHandInKind}`)}</span> : null}
        </p>
      ) : (
        <p className="text-sm">{t("handedInCount", { count: item.attemptsUsed ?? 0 })}</p>
      )}
      {item.score !== undefined && item.maxScore !== undefined ? (
        <p className="text-sm">
          {t("score")} <PaperScore score={item.score} maximum={item.maxScore} />
        </p>
      ) : isReleased ? null : (
        <p className="text-sm text-fg-muted">{t("resultsLater")}</p>
      )}
      {attemptId && resultHref ? (
        <span className="flex pt-2">
          <Button variant="secondary" label={t("seeResult")} href={resultHref(attemptId)} />
        </span>
      ) : null}
    </div>
  );
}
