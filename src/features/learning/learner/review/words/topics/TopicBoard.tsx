"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ALL_FILTER } from "@/entities/learning/review/review.constants";
import { learnerCards } from "@/entities/learning/review/review.selectors";
import {
  cardInTopic,
  topicGroups,
  topicMatches,
  wordLanguages,
} from "@/entities/learning/review/review.topics";
import { NO_TOPIC } from "@/entities/learning/review/review.topics.constants";
import { matchesQuery } from "@/entities/learning/review/review.words";
import type { Locale } from "@/i18n/routing";
import { formatLanguage } from "@/shared/lib/format";
import type { ReviewLearner } from "../../shared/useReviewLearner";
import { ArrowDown } from "@/ui/icons/lucide";
import { TopicTile } from "./TopicTile";
import { UNSORTED_ID } from "./topics.constants";
import { UnsortedWords } from "./UnsortedWords";

/** The learner's words by what they are about, whatever video or language they came from. */
export function TopicBoard({ learner }: { learner: ReviewLearner }) {
  const t = useTranslations("learnerReview.topics"),
    tList = useTranslations("learnerReview.wordList"),
    locale = useLocale() as Locale;
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState<string>(ALL_FILTER);
  const { store, learnerId, now, zone } = learner;
  const chosen = language === ALL_FILTER ? null : language;
  const all = topicGroups(store, learnerId, now, zone, chosen);
  const cards = learnerCards(store, learnerId);
  const languages = wordLanguages(cards);
  const groups = all.filter(
    ({ topic, words }) =>
      topicMatches(t(`names.${topic}`), query) || words.some((card) => matchesQuery(card, query)),
  );
  const unsorted = cards.filter(
    (card) =>
      cardInTopic(card, NO_TOPIC) && (!chosen || card.language === chosen) && matchesQuery(card, query),
  );

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <TextInput
          type="search"
          label={tList("search")}
          placeholder={t("searchPlaceholder")}
          value={query}
          onChange={setQuery}
          autoComplete="off"
        />
        <Selector
          label={t("language")}
          value={language}
          onChange={setLanguage}
          options={[
            { value: ALL_FILTER, label: t("allLanguages") },
            ...languages.map((code) => ({ value: code, label: formatLanguage(code, locale) })),
          ]}
        />
      </div>
      {groups.length ? (
        <section aria-label={t("listLabel")} className="flex min-w-0 flex-col gap-3">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <p role="status" className="text-sm text-fg-muted">
              {t("overview", {
                words: groups.reduce((total, group) => total + group.words.length, 0),
                topics: groups.length,
              })}
            </p>
            {unsorted.length ? (
              <Button
                size="sm"
                variant="ghost"
                label={t("unsortedTitle", { count: unsorted.length })}
                icon={<Icon icon={ArrowDown} size="sm" />}
                onClick={() => document.getElementById(UNSORTED_ID)?.scrollIntoView()}
              />
            ) : null}
          </div>
          <ul className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {groups.map((group) => (
              <TopicTile key={group.topic} group={group} query={query} language={chosen} />
            ))}
          </ul>
        </section>
      ) : null}
      {unsorted.length ? <UnsortedWords words={unsorted} /> : null}
      {!groups.length && !unsorted.length ? (
        <EmptyState
          title={t("noMatchTitle")}
          description={t("noMatchNote")}
          actions={
            <Button
              variant="secondary"
              label={tList("clearFilters")}
              onClick={() => {
                setQuery("");
                setLanguage(ALL_FILTER);
              }}
            />
          }
        />
      ) : null}
    </div>
  );
}
