"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { DECK_KINDS, OWN_DECK_ID, REVIEW_CARD_TYPES } from "@/entities/learning/review/review.constants";
import { learnerCards } from "@/entities/learning/review/review.selectors";
import { reviewDecks } from "@/entities/learning/review/review.stats";
import type { ReviewAction, WordFilter } from "@/entities/learning/review/review.types";
import { DEFAULT_WORD_FILTER, filterWords } from "@/entities/learning/review/review.words";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { ArrowLeft } from "@/ui/icons/lucide";
import { useReviewLearner } from "../shared/useReviewLearner";
import { BulkBar } from "./BulkBar";
import { WORD_PAGE_SIZE } from "./wordList.constants";
import { useDeckLabel } from "../shared/useDeckLabel";
import { WordFilters } from "./WordFilters";
import { WordRows, wordRowOf } from "./WordRows";

/**
 * Every card the learner has: search, filters, sort and numbered pages, with bulk actions on the rows
 * ticked. A card's own page (meaning, note, history) is one click away.
 */
export function WordListContent() {
  const t = useTranslations("learnerReview.wordList"),
    tDecks = useTranslations("learnerReview.decks"),
    deckLabel = useDeckLabel(),
    learner = useReviewLearner();
  const [filter, setFilter] = useState<WordFilter>(DEFAULT_WORD_FILTER);
  const [picked, setPicked] = useState<readonly string[]>([]);

  const header = (
    <header className="flex min-w-0 flex-col gap-2">
      <span className="self-start">
        <Button
          size="sm"
          variant="ghost"
          label={t("back")}
          icon={<Icon icon={ArrowLeft} size="sm" />}
          href={LEARNING_ROUTES.review}
        />
      </span>
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <p className="max-w-2xl text-sm text-fg-muted">{t("description")}</p>
    </header>
  );

  if (!learner)
    return (
      <div className="flex min-w-0 flex-col gap-6">
        {header}
        <EmptyState title={t("unavailable")} description={t("unavailableNote")} />
      </div>
    );

  const { preview, store, learnerId, now, zone } = learner;
  const cards = learnerCards(store, learnerId);
  const decks = reviewDecks(store, learnerId, now, zone);
  const deckTitles = new Map(decks.map((deck) => [deck.id, deckLabel(deck)]));
  const matches = filterWords(cards, filter);
  // A card deleted or filtered away is dropped from the selection here, so a bulk action never reaches it.
  const visible = new Set(matches.map((card) => card.id));
  const selected = picked.filter((id) => visible.has(id));
  const selectedSet = new Set(selected);
  // Paging restarts from page one whenever the list is narrowed or reordered.
  const listKey = JSON.stringify(filter);

  function toggle(ids: readonly string[], checked: boolean) {
    setPicked((current) =>
      checked ? [...new Set([...current, ...ids])] : current.filter((id) => !ids.includes(id)),
    );
  }

  function act(action: ReviewAction) {
    preview.actOnCards(selected, action);
    setPicked([]);
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {header}
      {!cards.length ? (
        <EmptyState
          title={t("emptyTitle")}
          description={t("emptyNote")}
          actions={<Button variant="primary" label={t("openVideo")} href={LEARNING_ROUTES.assignments} />}
        />
      ) : (
        <>
          <WordFilters filter={filter} decks={decks} onChange={setFilter} />
          {selected.length ? (
            <BulkBar
              count={selected.length}
              canMove={matches.some(
                (card) => selectedSet.has(card.id) && card.cardType === REVIEW_CARD_TYPES.WORD,
              )}
              decks={
                decks.length
                  ? decks
                  : [{ id: OWN_DECK_ID, kind: DECK_KINDS.OWN, title: null, due: 0, fresh: 0, total: 0 }]
              }
              onAction={act}
              onMove={(deckId) => {
                preview.moveCards(selected, deckId);
                setPicked([]);
              }}
              onClear={() => setPicked([])}
            />
          ) : null}
          {!matches.length ? (
            <EmptyState
              title={t("noMatchTitle")}
              description={t("noMatchNote")}
              actions={
                <Button
                  variant="secondary"
                  label={t("clearFilters")}
                  onClick={() => setFilter(DEFAULT_WORD_FILTER)}
                />
              }
            />
          ) : (
            <section aria-label={t("listLabel")} className="flex min-w-0 flex-col gap-3">
              <PagedList key={listKey} items={matches} pageSize={WORD_PAGE_SIZE}>
                {(page) => {
                  const pageIds = page.map((card) => card.id);
                  const pageSelected = pageIds.filter((id) => selectedSet.has(id)).length;
                  return (
                    <>
                      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
                        <CheckboxInput
                          size="sm"
                          label={t("selectPage")}
                          value={
                            pageSelected === pageIds.length ? true : pageSelected ? "indeterminate" : false
                          }
                          onChange={(checked) => toggle(pageIds, checked)}
                        />
                        <p className="text-sm text-fg-muted">{t("count", { count: matches.length })}</p>
                        {selected.length < matches.length ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            label={t("selectAll", { count: matches.length })}
                            onClick={() =>
                              toggle(
                                matches.map((card) => card.id),
                                true,
                              )
                            }
                          />
                        ) : null}
                      </div>
                      <WordRows
                        rows={page.map((card) =>
                          wordRowOf(card, deckTitles.get(card.deckId) ?? tDecks("own")),
                        )}
                        selected={selectedSet}
                        onToggle={(id, checked) => toggle([id], checked)}
                      />
                    </>
                  );
                }}
              </PagedList>
            </section>
          )}
        </>
      )}
    </div>
  );
}
