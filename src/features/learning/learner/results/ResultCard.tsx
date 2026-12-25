"use client";
import { PaperScore } from "@/features/learning/shared/PaperScore";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Icon } from "@astryxdesign/core/Icon";
import { LEARNER_RESULT_STATUSES as RESULT } from "@/entities/learning/assessment/learnerRounds.constants";
import type { LearnerResult } from "@/entities/learning/assessment/learnerRounds.selectors";
import { useReturnLink } from "@/features/learning/hooks/useReturnLink";
import { CountedScoreBadge } from "@/features/learning/shared/assessment/CountedScoreBadge";
import { scoreFill } from "@/features/learning/shared/scoreTone";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { formatDateTime } from "@/shared/lib/format";
import { CalendarClock, Users } from "@/ui/icons/lucide";

const PERCENT = 100;

/** What a card shows of a handed-in paper. */
export type ResultCardItem = Omit<LearnerResult, "roundId" | "classId">;

/** One handed-in paper: its name with the score beside it, then where and when it was written. */
export function ResultCard({ item }: { item: ResultCardItem }) {
  const t = useTranslations("learnerRounds.results"),
    locale = useLocale() as Locale;
  const linkBack = useReturnLink();
  return (
    <Link
      href={linkBack(LEARNING_ROUTES.result(item.attemptId))}
      className="group flex h-full min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5 transition-colors duration-fast hover:border-border-strong"
    >
      <span className="flex min-w-0 items-start justify-between gap-4">
        <span className="min-w-0">
          <span className="block font-semibold break-words group-hover:underline">{item.name}</span>
          {item.examTitle === item.name ? null : (
            <span className="mt-1 block text-xs break-words text-fg-muted">{item.examTitle}</span>
          )}
        </span>
        <Outcome item={item} />
      </span>
      <span className="mt-auto flex min-w-0 flex-col gap-1.5 text-xs text-fg-muted">
        {item.className ? (
          <span className="flex min-w-0 items-center gap-2">
            <Icon icon={Users} size="sm" color="secondary" />
            <span className="min-w-0 break-words">{item.className}</span>
          </span>
        ) : null}
        <span className="flex min-w-0 flex-wrap items-center gap-2">
          <Icon icon={CalendarClock} size="sm" color="secondary" />
          <span className="min-w-0">
            {t("handedInAt", { date: formatDateTime(item.submittedAt, locale) })}
          </span>
          {item.isLate ? <Badge variant="warning" label={t("late")} /> : null}
          {item.isCounted && item.hasRetakes ? <CountedScoreBadge /> : null}
        </span>
      </span>
    </Link>
  );
}

/** The score with a thin line for its share, or what the paper waits for. */
function Outcome({ item }: { item: ResultCardItem }) {
  const t = useTranslations("learnerRounds.results");
  const { score, maximum } = item;
  if (score === undefined || maximum === undefined) {
    const isReleased = item.status === RESULT.RELEASED;
    return (
      <span className="shrink-0">
        <Badge
          variant={isReleased ? "success" : "warning"}
          label={t(isReleased ? "releasedBadge" : "stats.waiting")}
        />
      </span>
    );
  }
  const share = maximum > 0 ? Math.min(score / maximum, 1) : 0;
  return (
    <span className="flex w-20 shrink-0 flex-col items-end gap-1.5">
      <PaperScore score={score} maximum={maximum} />
      <span aria-hidden="true" className="h-1 w-full overflow-hidden rounded-full bg-surface-sunken">
        <span
          className={`block h-full rounded-full ${scoreFill(score, maximum)}`}
          style={{ width: `${share * PERCENT}%` }}
        />
      </span>
    </span>
  );
}
