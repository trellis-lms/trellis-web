"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import type { ReviewCard } from "@/entities/learning/review/review.types";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { Link } from "@/i18n/navigation";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { SentenceText } from "../../shared/SentenceText";
import { TopicSelector } from "./TopicSelector";
import { UNSORTED_ID, UNSORTED_PAGE_SIZE } from "./topics.constants";
import { useMoveToTopic } from "./useMoveToTopic";

/**
 * Words whose topic was not clear. The sentence is shown because it is what tells "bank" the river from
 * "bank" the money, and the likely topics are one press away.
 */
export function UnsortedWords({ words }: { words: readonly ReviewCard[] }) {
  const t = useTranslations("learnerReview.topics"),
    move = useMoveToTopic();
  return (
    <section
      id={UNSORTED_ID}
      aria-label={t("unsortedTitle", { count: words.length })}
      className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-5"
    >
      <div>
        <h2 className="text-lg font-semibold">{t("unsortedTitle", { count: words.length })}</h2>
        <p className="mt-1 text-sm text-fg-muted">{t("unsortedNote")}</p>
      </div>
      <PagedList items={words} pageSize={UNSORTED_PAGE_SIZE}>
        {(page) => (
          <ul className="divide-y divide-border border-t border-border">
            {page.map((card) => (
              <li
                key={card.id}
                className="grid min-w-0 gap-3 py-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-6"
              >
                <div className="min-w-0">
                  <p className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                    <Link
                      href={LEARNING_ROUTES.reviewWord(card.id)}
                      className="font-medium break-words text-fg-brand hover:underline"
                    >
                      {card.surface}
                    </Link>
                    <span className="text-sm text-fg-muted">{card.meaning}</span>
                  </p>
                  {card.sources[0]?.text ? (
                    <div className="mt-1 text-sm">
                      <SentenceText text={card.sources[0].text} word={card.surface} />
                    </div>
                  ) : null}
                </div>
                <div className="flex min-w-0 flex-wrap items-center gap-2 lg:justify-end">
                  {card.topicSuggestions.map((topic) => (
                    <Button
                      key={topic}
                      size="sm"
                      variant="secondary"
                      label={t(`names.${topic}`)}
                      aria-label={t("putIn", { word: card.surface, topic: t(`names.${topic}`) })}
                      onClick={() => move([card.id], topic)}
                    />
                  ))}
                  <span className="w-44">
                    <TopicSelector
                      isLabelHidden
                      label={t("chooseFor", { word: card.surface })}
                      placeholder={card.topicSuggestions.length ? t("chooseOther") : t("choose")}
                      onChange={(topic) => move([card.id], topic)}
                    />
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </PagedList>
    </section>
  );
}
