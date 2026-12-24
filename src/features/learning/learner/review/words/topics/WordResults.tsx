"use client";

import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { effectiveDue } from "@/entities/learning/review/review.selectors";
import { REVIEW_STATES } from "@/entities/learning/review/review.constants";
import type { ReviewCard } from "@/entities/learning/review/review.types";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { formatDate, formatLanguage } from "@/shared/lib/format";
import { STATE_BADGES, WORD_PAGE_SIZE } from "../wordList.constants";
import { WordReading } from "../WordReading";

/** The words a search on the topic board found, each one press from its card. */
export function WordResults({ words }: { words: readonly ReviewCard[] }) {
  const t = useTranslations("learnerReview.topics"),
    tList = useTranslations("learnerReview.wordList"),
    tStates = useTranslations("learnerReview.states"),
    locale = useLocale() as Locale;
  return (
    <section aria-label={t("foundWords", { count: words.length })} className="flex min-w-0 flex-col gap-3">
      <h2 role="status" className="text-lg font-semibold">
        {t("foundWords", { count: words.length })}
      </h2>
      <PagedList items={words} pageSize={WORD_PAGE_SIZE}>
        {(page) => (
          <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
            {page.map((card) => {
              const isScheduled = card.state !== REVIEW_STATES.NEW && card.state !== REVIEW_STATES.SUSPENDED;
              return (
                <li key={card.id}>
                  <Link
                    href={LEARNING_ROUTES.reviewWord(card.id)}
                    className="grid min-w-0 gap-x-4 gap-y-1 px-4 py-3 transition-colors duration-fast hover:bg-surface-hover sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] sm:items-center"
                  >
                    <span className="min-w-0">
                      <span lang={card.language} className="block font-medium break-words text-fg-brand">
                        {card.surface}
                      </span>
                      <WordReading pronunciation={card.pronunciation} language={card.language} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm break-words">{card.meaning}</span>
                      <span className="block text-xs text-fg-muted">
                        {`${card.topic ? t(`names.${card.topic}`) : t("none")} · ${formatLanguage(card.language, locale)}`}
                      </span>
                    </span>
                    <span className="flex flex-wrap items-center gap-2 text-xs text-fg-muted sm:justify-end">
                      {isScheduled ? (
                        <span>{tList("dueShort", { date: formatDate(effectiveDue(card), locale) })}</span>
                      ) : null}
                      <Badge variant={STATE_BADGES[card.state]} label={tStates(card.state)} />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </PagedList>
    </section>
  );
}
