"use client";

import { useLocale, useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { MISTAKE_SOURCES } from "@/entities/learning/mistakes/mistakes.constants";
import { mistakeKindCounts, recentlyFixed } from "@/entities/learning/mistakes/mistakes.selectors";
import type { Mistake } from "@/entities/learning/mistakes/mistakes.types";
import { MathText } from "@/features/learning/shared/math/MathText";
import type { Locale } from "@/i18n/routing";
import { formatTimeAgo } from "@/shared/lib/format";
import { CircleCheck } from "@/ui/icons/lucide";

const RECENT_LIMIT = 4;
const PERCENT = 100;
const CARD_CLASS = "flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5";

/** What the whole notebook says, whatever the list is narrowed to: the weak kinds, and the latest wins. */
export function MistakeRail({ entries, now }: { entries: readonly Mistake[]; now: Date }) {
  const t = useTranslations("mistakes.rail"),
    tKinds = useTranslations("mistakes.kinds"),
    locale = useLocale() as Locale;
  const kinds = mistakeKindCounts(entries);
  const most = Math.max(1, ...kinds.map((item) => item.misses));
  const fixed = recentlyFixed(entries, RECENT_LIMIT);
  return (
    <aside className="grid min-w-0 items-start gap-4 md:grid-cols-2 xl:grid-cols-1">
      <section className={CARD_CLASS}>
        <div>
          <h2 className="font-semibold">{t("kindsTitle")}</h2>
          <p className="mt-1 text-xs text-fg-muted">{t("kindsNote")}</p>
        </div>
        <ul className="flex flex-col gap-3">
          {kinds.map(({ kind, misses }) => (
            <li key={kind} className="flex min-w-0 flex-col gap-1.5">
              <span className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 break-words">{tKinds(kind)}</span>
                <span className="shrink-0 text-xs text-fg-muted">{t("times", { count: misses })}</span>
              </span>
              <span aria-hidden className="block h-1.5 overflow-hidden rounded-control bg-surface-sunken">
                <span
                  className="block h-full rounded-control bg-brand"
                  style={{ width: `${(misses / most) * PERCENT}%` }}
                />
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className={CARD_CLASS}>
        <h2 className="font-semibold">{t("fixedTitle")}</h2>
        {fixed.length ? (
          <ul className="flex flex-col gap-3">
            {fixed.map((entry) => (
              <li key={entry.id} className="flex min-w-0 items-start gap-2 text-sm">
                <Icon icon={CircleCheck} size="sm" className="mt-0.5 shrink-0 text-success" />
                <span className="min-w-0">
                  <span className="line-clamp-2 break-words">
                    {entry.source === MISTAKE_SOURCES.VIDEO ? (
                      entry.sentence.text
                    ) : (
                      <MathText text={entry.question.prompt} />
                    )}
                  </span>
                  <span className="mt-0.5 block text-xs text-fg-muted">
                    {entry.fixedAt ? formatTimeAgo(entry.fixedAt, locale, now) : null}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-fg-muted">{t("fixedNone")}</p>
        )}
      </section>
    </aside>
  );
}
