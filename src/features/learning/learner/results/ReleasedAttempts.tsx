"use client";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { formatDateTime } from "@/shared/lib/format";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { countedResult, submittedAttempts } from "@/entities/learning/assessment/learnerRounds.selectors";
import type { LearnerDelivery } from "@/entities/learning/assessment/assessmentRuntime.selectors";
import { withReturnTo } from "@/shared/navigation/returnTo";
import { CountedScoreBadge } from "@/features/learning/shared/assessment/CountedScoreBadge";
import { scoreTone } from "@/features/learning/shared/scoreTone";

/** Every released attempt of the round, newest first: a retake never takes an earlier result away. */
export function ReleasedAttempts({
  delivery,
  currentId,
  from,
}: {
  delivery: LearnerDelivery;
  currentId: string;
  /** Where the reader came from: switching attempts must not turn "back" into the attempt just left. */
  from: string | undefined;
}) {
  const t = useTranslations("learnerRounds.result"),
    tResults = useTranslations("learnerRounds.results"),
    locale = useLocale() as Locale;
  const handIns = submittedAttempts(delivery);
  const released = handIns.filter((item) => item.score !== undefined).toReversed();
  const counted = countedResult(delivery)?.id;
  if (!released.length || handIns.length < 2) return null;
  return (
    <section className="min-w-0 space-y-3">
      <h2 className="text-lg font-semibold">{t("releasedAttempts")}</h2>
      <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
        {released.map((item) => (
          <li key={item.id}>
            <Link
              href={withReturnTo(LEARNING_ROUTES.result(item.id), from ?? LEARNING_ROUTES.results)}
              aria-current={item.id === currentId ? "page" : undefined}
              className="flex min-w-0 flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm transition-colors duration-fast hover:bg-surface-hover focus-visible:-outline-offset-2 aria-[current=page]:bg-info-subtle"
            >
              <span className="min-w-0">
                {t("handedInAt", {
                  date: formatDateTime(item.submittedAt ?? item.startedAt ?? "", locale),
                })}
              </span>
              <span className="flex flex-wrap items-center gap-2">
                {item.id === counted ? <CountedScoreBadge /> : null}
                <span className={`font-semibold ${scoreTone(item.score ?? 0, item.maximum ?? 0)}`}>
                  {tResults("score", { score: item.score ?? 0, maximum: item.maximum ?? 0 })}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
