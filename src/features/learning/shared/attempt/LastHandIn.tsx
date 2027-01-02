"use client";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { RESULT_STATUS } from "@/entities/examAttempts/examAttempts.constants";
import type { AssignmentItem } from "@/entities/examRounds/examRounds.types";
import { ScoreRing } from "@/features/learning/shared/ScoreRing";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";

/** When and how the last paper was handed in, its score once open, and the way to its result page. */
export function LastHandIn({
  item,
  resultHref,
  isResultMain = false,
}: {
  item: AssignmentItem;
  /** The result is the one thing left to do here, so its button leads. */
  isResultMain?: boolean;
  /** Where the open result is; without it the page shows the result itself. */
  resultHref?: (attemptId: string) => string;
}) {
  const t = useTranslations("examRounds.attempt"),
    locale = useLocale() as Locale;
  const isReleased = item.resultStatus === RESULT_STATUS.RELEASED;
  // A waiting paper has a result page too: it shows what is already marked.
  const attemptId = isReleased ? item.resultAttemptId : item.lastHandedInAttemptId;
  const { score, maxScore } = item;
  const hasScore = score !== undefined && maxScore !== undefined;
  return (
    <div className="space-y-3">
      {score !== undefined && maxScore !== undefined ? <ScoreRing score={score} maximum={maxScore} /> : null}
      <div className="space-y-1">
        <p className="text-sm font-semibold">{t("handedInTitle")}</p>
        {item.lastHandedInAt ? (
          <p className="text-sm text-fg-muted">
            {t("handedInWhen", { date: formatDateTime(item.lastHandedInAt, locale) })}
            {item.lastHandInKind ? <span className="ml-1">{t(`kinds.${item.lastHandInKind}`)}</span> : null}
          </p>
        ) : (
          <p className="text-sm text-fg-muted">{t("handedInCount", { count: item.attemptsUsed ?? 0 })}</p>
        )}
        {!hasScore && !isReleased ? <p className="text-sm text-fg-muted">{t("resultsLater")}</p> : null}
      </div>
      {attemptId && resultHref ? (
        <span className="grid">
          <Button
            variant={isResultMain ? "primary" : "secondary"}
            label={t("seeResult")}
            href={resultHref(attemptId)}
          />
        </span>
      ) : null}
    </div>
  );
}
