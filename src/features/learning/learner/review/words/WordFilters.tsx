"use client";

import { useLocale, useTranslations } from "next-intl";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ALL_FILTER, REVIEW_CARD_TYPES, WORD_SORTS } from "@/entities/learning/review/review.constants";
import { isTopicFilter } from "@/entities/learning/review/review.topics";
import { NO_TOPIC, WORD_TOPIC_ORDER } from "@/entities/learning/review/review.topics.constants";
import type { ReviewDeck, ReviewState, WordFilter, WordSort } from "@/entities/learning/review/review.types";
import type { Locale } from "@/i18n/routing";
import { formatLanguage } from "@/shared/lib/format";
import { useDeckLabel } from "../shared/useDeckLabel";
import { STATE_ORDER } from "./wordList.constants";

type Props = {
  filter: WordFilter;
  decks: readonly ReviewDeck[];
  languages: readonly string[];
  onChange: (filter: WordFilter) => void;
};

const CARD_TYPES = Object.values(REVIEW_CARD_TYPES);
const SORTS: readonly WordSort[] = [WORD_SORTS.DUE, WORD_SORTS.ADDED, WORD_SORTS.LAPSES];

function isSort(value: string): value is WordSort {
  return (SORTS as readonly string[]).includes(value);
}

function isState(value: string): value is ReviewState {
  return (STATE_ORDER as readonly string[]).includes(value);
}

/** Search, topic, language, words or sentences, state, deck, "often forgotten" and the order: everything that narrows or reorders the list. */
export function WordFilters({ filter, decks, languages, onChange }: Props) {
  const t = useTranslations("learnerReview.wordList"),
    tTopics = useTranslations("learnerReview.topics"),
    locale = useLocale() as Locale,
    deckLabel = useDeckLabel(),
    tTypes = useTranslations("learnerReview.types"),
    tStates = useTranslations("learnerReview.states");
  return (
    <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div className="min-w-0 lg:col-span-2">
        <TextInput
          type="search"
          label={t("search")}
          placeholder={t("searchPlaceholder")}
          value={filter.query}
          onChange={(query) => onChange({ ...filter, query })}
          autoComplete="off"
        />
      </div>
      <Selector
        label={tTopics("label")}
        value={filter.topic || ALL_FILTER}
        onChange={(value) => onChange({ ...filter, topic: isTopicFilter(value) ? value : "" })}
        options={[
          { value: ALL_FILTER, label: tTopics("all") },
          ...WORD_TOPIC_ORDER.map((topic) => ({ value: topic, label: tTopics(`names.${topic}`) })),
          { value: NO_TOPIC, label: tTopics("none") },
        ]}
      />
      <Selector
        label={tTopics("language")}
        value={filter.language || ALL_FILTER}
        onChange={(value) => onChange({ ...filter, language: value === ALL_FILTER ? "" : value })}
        options={[
          { value: ALL_FILTER, label: tTopics("allLanguages") },
          ...languages.map((code) => ({ value: code, label: formatLanguage(code, locale) })),
        ]}
      />
      {/* A topic holds words only, so there is no kind of card to choose inside one. */}
      {filter.topic ? null : (
        <Selector
          label={tTypes("label")}
          value={filter.cardType || ALL_FILTER}
          onChange={(value) =>
            onChange({ ...filter, cardType: CARD_TYPES.find((type) => type === value) ?? "" })
          }
          options={[
            { value: ALL_FILTER, label: tTypes("all") },
            ...CARD_TYPES.map((type) => ({ value: type, label: tTypes(type) })),
          ]}
        />
      )}
      <Selector
        label={t("stateFilter")}
        value={filter.state || ALL_FILTER}
        onChange={(value) => onChange({ ...filter, state: isState(value) ? value : "" })}
        options={[
          { value: ALL_FILTER, label: t("allStates") },
          ...STATE_ORDER.map((state) => ({ value: state, label: tStates(state) })),
        ]}
      />
      <Selector
        label={t("deckFilter")}
        value={filter.deckId}
        onChange={(deckId) => onChange({ ...filter, deckId })}
        options={[
          { value: ALL_FILTER, label: t("allDecks") },
          ...decks.map((deck) => ({ value: deck.id, label: deckLabel(deck) })),
        ]}
      />
      <Selector
        label={t("sort")}
        value={filter.sort}
        onChange={(sort) => onChange({ ...filter, sort: isSort(sort) ? sort : WORD_SORTS.DUE })}
        options={SORTS.map((sort) => ({ value: sort, label: t(`sorts.${sort}`) }))}
      />
      <div className={filter.topic ? "self-end" : "sm:col-span-2 lg:col-span-4"}>
        <CheckboxInput
          label={t("forgetful")}
          description={t("forgetfulNote")}
          value={filter.forgetfulOnly}
          onChange={(forgetfulOnly) => onChange({ ...filter, forgetfulOnly })}
        />
      </div>
    </div>
  );
}
