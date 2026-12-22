"use client";

import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import type { TopicGroup } from "@/entities/learning/review/review.types";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { formatLanguage } from "@/shared/lib/format";
import { IconTile } from "@/ui/primitives/IconTile";
import { useSessionLink } from "../../shared/useSessionLink";
import { WordReading } from "../WordReading";
import { NAMED_LANGUAGES, TILE_WORDS, TOPIC_ICONS } from "./topics.constants";

/** One topic: a few of its words with their meanings, so it is recognised at a glance, and a review of just it. */
export function TopicTile({ group, language }: { group: TopicGroup; language: string | null }) {
  const t = useTranslations("learnerReview.topics"),
    locale = useLocale() as Locale,
    sessionLink = useSessionLink();
  const { topic, words, today, known, languages } = group;
  // Names of up to two languages fit on one line; more would wrap and push the tiles out of line.
  const languageText =
    languages.length > NAMED_LANGUAGES
      ? t("languageCount", { count: languages.length })
      : languages.map((code) => formatLanguage(code, locale)).join(", ");
  // One word of each language in turn, so a topic that holds several shows it.
  const turn = new Map(
    languages.flatMap((code) =>
      words.filter((card) => card.language === code).map((card, index) => [card.id, index] as const),
    ),
  );
  const shown = words.toSorted((a, b) => (turn.get(a.id) ?? 0) - (turn.get(b.id) ?? 0)).slice(0, TILE_WORDS);
  return (
    <li className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5">
      <div className="flex min-w-0 items-center gap-3">
        <IconTile icon={TOPIC_ICONS[topic]} />
        <div className="min-w-0">
          <h3 className="font-semibold break-words">
            <Link href={LEARNING_ROUTES.reviewTopic(topic)} className="hover:text-fg-brand hover:underline">
              {t(`names.${topic}`)}
            </Link>
          </h3>
          <p className="text-xs text-fg-muted">
            {`${t("wordCount", { count: words.length })} · ${languageText}`}
          </p>
        </div>
      </div>
      <ul className="flex min-w-0 flex-1 flex-col gap-2 text-sm">
        {shown.map((card) => (
          <li key={card.id} className="flex min-w-0 items-baseline justify-between gap-3">
            <span className="min-w-0 shrink-0">
              <span lang={card.language} className="block font-medium">
                {card.surface}
              </span>
              <WordReading pronunciation={card.pronunciation} />
            </span>
            <span className="min-w-0 truncate text-fg-muted">{card.meaning}</span>
          </li>
        ))}
      </ul>
      <div className="flex min-w-0 flex-col gap-1.5">
        <p className="text-xs text-fg-muted">{t("knownCount", { known, total: words.length })}</p>
        <ProgressBar
          isLabelHidden
          label={t("knownCount", { known, total: words.length })}
          value={known}
          max={words.length}
        />
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2 border-t border-border pt-4">
        {today ? (
          <Button
            size="sm"
            variant="secondary"
            label={t("reviewCount", { count: today })}
            aria-label={t("reviewTopic", { count: today, topic: t(`names.${topic}`) })}
            {...sessionLink(
              LEARNING_ROUTES.reviewSession(undefined, { topic, language: language ?? undefined }),
            )}
          />
        ) : (
          <span className="text-sm text-fg-muted">{t("doneToday")}</span>
        )}
        <span className="ml-auto">
          <Button
            size="sm"
            variant="ghost"
            label={t("open")}
            aria-label={t("openTopic", { topic: t(`names.${topic}`) })}
            href={LEARNING_ROUTES.reviewTopic(topic)}
          />
        </span>
      </div>
    </li>
  );
}
