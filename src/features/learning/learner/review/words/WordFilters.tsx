"use client";

import { useTranslations } from "next-intl";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ALL_FILTER, REVIEW_CARD_TYPES, WORD_SORTS } from "@/entities/learning/review/review.constants";
import type { ReviewDeck, ReviewState, WordFilter, WordSort } from "@/entities/learning/review/review.types";
import { useDeckLabel } from "../shared/useDeckLabel";
import { STATE_ORDER } from "./wordList.constants";

type Props = {
  filter: WordFilter;
  decks: readonly ReviewDeck[];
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

/** Search, words or sentences, state, deck, "often forgotten" and the order: everything that narrows or reorders the list. */
export function WordFilters({ filter, decks, onChange }: Props) {
  const t = useTranslations("learnerReview.wordList"),
    deckLabel = useDeckLabel(),
    tTypes = useTranslations("learnerReview.types"),
    tStates = useTranslations("learnerReview.states");
  return (
    <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))]">
      <TextInput
        type="search"
        label={t("search")}
        placeholder={t("searchPlaceholder")}
        value={filter.query}
        onChange={(query) => onChange({ ...filter, query })}
        autoComplete="off"
      />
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
      <div className="sm:col-span-2 lg:col-span-5">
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
