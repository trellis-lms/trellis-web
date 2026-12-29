"use client";

import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import type { CardSentence } from "@/entities/learning/review/review.types";
import {
  EXERCISE_CONTEXTS,
  EXERCISE_OUTCOMES,
} from "@/entities/learning/videoPractice/videoPractice.constants";
import type { ExerciseAttempt } from "@/entities/learning/videoPractice/videoPractice.types";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { SelfRatingBadge } from "@/features/learning/shared/SelfRatingBadge";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { ExternalLink } from "@/ui/icons/lucide";

const CONTEXT_KEYS = {
  [EXERCISE_CONTEXTS.REVIEW]: "inReview",
  [EXERCISE_CONTEXTS.SELF_STUDY]: "selfStudy",
  [EXERCISE_CONTEXTS.LESSON]: "inLesson",
} as const;

const ATTEMPT_PAGE_SIZE = 5;
const OUTCOME_BADGES = {
  [EXERCISE_OUTCOMES.FINE]: "green",
  [EXERCISE_OUTCOMES.SHAKY]: "orange",
  [EXERCISE_OUTCOMES.MISSED]: "red",
} as const;

type Props = { sentence: CardSentence; href: string | null; attempts: readonly ExerciseAttempt[] };

/** What only a sentence card has: the video it is from, and every time it was practised, there or in Review. */
export function SentenceCardSections({ sentence, href, attempts }: Props) {
  const t = useTranslations("learnerReview.sentence"),
    tPractice = useTranslations("videoPractice"),
    tDecks = useTranslations("learnerReview.decks"),
    locale = useLocale() as Locale;
  const title = t("attemptsTitle", { count: attempts.length });
  return (
    <>
      <section className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface p-5">
        <h2 className="min-w-0 flex-1 basis-56 font-semibold break-words">
          {t("fromVideo", { title: sentence.videoTitle || tDecks("untitledVideo") })}
        </h2>
        {href ? (
          <Button
            size="sm"
            variant="secondary"
            label={t("watch")}
            href={href}
            // The video page carries the player's security headers, which only a new document picks up.
            target="_blank"
            icon={<Icon icon={ExternalLink} size="sm" />}
          />
        ) : null}
      </section>
      <section
        aria-label={title}
        className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-5"
      >
        <h2 className="text-lg font-semibold">{title}</h2>
        {attempts.length ? (
          <PagedList items={attempts.toReversed()} pageSize={ATTEMPT_PAGE_SIZE}>
            {(page) => (
              <ul className="divide-y divide-border">
                {page.map((attempt) => (
                  <li key={attempt.id} className="flex min-w-0 flex-col gap-1 py-2.5 text-sm">
                    <p className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                      <span className="font-medium">{tPractice(`modes.${attempt.kind}.label`)}</span>
                      <span className="flex items-center gap-2">
                        {attempt.selfRating ? (
                          <SelfRatingBadge rating={attempt.selfRating} />
                        ) : (
                          <>
                            {attempt.score === null ? null : (
                              <span className="text-xs text-fg-muted tabular-nums">
                                {t("score", { score: attempt.score })}
                              </span>
                            )}
                            <Badge
                              variant={OUTCOME_BADGES[attempt.outcome]}
                              label={tPractice(`result.${attempt.outcome}`)}
                            />
                          </>
                        )}
                      </span>
                    </p>
                    {attempt.answer ? (
                      <p className="break-words text-fg-muted">
                        {t("yourAnswer", { answer: attempt.answer })}
                      </p>
                    ) : null}
                    <p className="text-xs text-fg-subtle">
                      {[formatDateTime(attempt.at, locale), t(CONTEXT_KEYS[attempt.context])].join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </PagedList>
        ) : (
          <p className="text-sm text-fg-muted">{t("noAttempts")}</p>
        )}
      </section>
    </>
  );
}
