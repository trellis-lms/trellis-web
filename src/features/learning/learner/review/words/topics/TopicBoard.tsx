"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  ALL_FILTER,
  REVIEW_CARD_TYPES,
  TOPIC_SORTS,
  WORD_SORTS,
} from "@/entities/learning/review/review.constants";
import { learnerCards } from "@/entities/learning/review/review.selectors";
import {
  cardInTopic,
  sortTopicGroups,
  topicGroups,
  topicMatches,
  wordLanguages,
} from "@/entities/learning/review/review.topics";
import { NO_TOPIC } from "@/entities/learning/review/review.topics.constants";
import type { ReviewCard, TopicGroup, TopicSort, WordTopic } from "@/entities/learning/review/review.types";
import { DEFAULT_WORD_FILTER, filterWords } from "@/entities/learning/review/review.words";
import { LIST_PAGE_SIZES } from "@/features/learning/shared/lists/lists.constants";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import type { Locale } from "@/i18n/routing";
import { formatLanguage } from "@/shared/lib/format";
import { ArrowDown } from "@/ui/icons/lucide";
import type { ReviewLearner } from "../../shared/useReviewLearner";
import { TopicTile } from "./TopicTile";
import { UNSORTED_ID } from "./topics.constants";
import { UnsortedWords } from "./UnsortedWords";
import { WordResults } from "./WordResults";

const SORTS = Object.values(TOPIC_SORTS);

/**
 * The learner's words by what they are about, whatever video or language they came from. A search
 * answers with the words themselves, and with the topics whose name matches.
 */
export function TopicBoard({ learner }: { learner: ReviewLearner }) {
  const t = useTranslations("learnerReview.topics"),
    locale = useLocale() as Locale;
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState<string>(ALL_FILTER);
  const [sort, setSort] = useState<TopicSort>(TOPIC_SORTS.WORDS);
  const { store, learnerId, now, zone } = learner;
  const chosen = language === ALL_FILTER ? null : language;
  const cards = learnerCards(store, learnerId);
  const languages = wordLanguages(cards);
  const search = query.trim();
  const nameOf = (topic: WordTopic) => t(`names.${topic}`);
  const groups = sortTopicGroups(
    topicGroups(store, learnerId, now, zone, chosen).filter(
      ({ topic }) => !search || topicMatches(nameOf(topic), search),
    ),
    sort,
    nameOf,
    locale,
  );
  const found = search
    ? filterWords(cards, {
        ...DEFAULT_WORD_FILTER,
        query: search,
        cardType: REVIEW_CARD_TYPES.WORD,
        language: chosen ?? "",
        sort: WORD_SORTS.NAME,
      })
    : [];
  const unsorted = search
    ? []
    : cards.filter((card) => cardInTopic(card, NO_TOPIC) && (!chosen || card.language === chosen));

  return (
    <TopicBoardView
      query={query}
      onQuery={setQuery}
      language={language}
      onLanguage={setLanguage}
      sort={sort}
      onSort={setSort}
      languages={languages}
      groups={groups}
      found={found}
      unsorted={unsorted}
    />
  );
}

type ViewProps = {
  query: string;
  onQuery: (query: string) => void;
  /** A language code, or `ALL_FILTER`. */
  language: string;
  onLanguage: (language: string) => void;
  sort: TopicSort;
  onSort: (sort: TopicSort) => void;
  languages: readonly string[];
  /** Already narrowed to the search and sorted. */
  groups: readonly TopicGroup[];
  /** Words whose own text matches the search. */
  found: readonly ReviewCard[];
  /** Words in no topic yet, of the chosen language. */
  unsorted: readonly ReviewCard[];
};

/** The board itself, whoever keeps the cards: the controls, the tiles, the matching and unsorted words. */
export function TopicBoardView({
  query,
  onQuery,
  language,
  onLanguage,
  sort,
  onSort,
  languages,
  groups,
  found,
  unsorted,
}: ViewProps) {
  const t = useTranslations("learnerReview.topics"),
    tList = useTranslations("learnerReview.wordList"),
    locale = useLocale() as Locale;
  const chosen = language === ALL_FILTER ? null : language;
  // Paging restarts from page one whenever the board is narrowed or reordered.
  const listKey = JSON.stringify([query.trim(), language, sort]);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="col-span-2 min-w-0">
          <TextInput
            type="search"
            label={tList("search")}
            placeholder={t("searchPlaceholder")}
            value={query}
            onChange={onQuery}
            autoComplete="off"
          />
        </div>
        <Selector
          label={t("language")}
          value={language}
          onChange={onLanguage}
          options={[
            { value: ALL_FILTER, label: t("allLanguages") },
            ...languages.map((code) => ({ value: code, label: formatLanguage(code, locale) })),
          ]}
        />
        <Selector
          label={tList("sort")}
          value={sort}
          onChange={(value) => onSort(SORTS.find((item) => item === value) ?? TOPIC_SORTS.WORDS)}
          options={SORTS.map((item) => ({ value: item, label: t(`sorts.${item}`) }))}
        />
      </div>
      {groups.length ? (
        <section aria-label={t("listLabel")} className="flex min-w-0 flex-col gap-3">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <p role="status" className="text-sm text-fg-muted">
              {t("overview", {
                words: groups.reduce((total, group) => total + (group.count ?? group.words.length), 0),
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
          <PagedList key={listKey} items={groups} pageSize={LIST_PAGE_SIZES.CARDS}>
            {(page) => (
              <ul className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {page.map((group) => (
                  <TopicTile key={group.topic} group={group} language={chosen} />
                ))}
              </ul>
            )}
          </PagedList>
        </section>
      ) : null}
      {found.length ? <WordResults key={listKey} words={found} /> : null}
      {unsorted.length ? <UnsortedWords words={unsorted} /> : null}
      {!groups.length && !unsorted.length && !found.length ? (
        <EmptyState
          title={t("noMatchTitle")}
          description={t("noMatchNote")}
          actions={
            <Button
              variant="secondary"
              label={tList("clearFilters")}
              onClick={() => {
                onQuery("");
                onLanguage(ALL_FILTER);
              }}
            />
          }
        />
      ) : null}
    </div>
  );
}
