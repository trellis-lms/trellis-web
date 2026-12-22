"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { DECK_KINDS } from "@/entities/learning/review/review.constants";
import type { ReviewDeck } from "@/entities/learning/review/review.types";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { useDeckLabel } from "../shared/useDeckLabel";
import { DECK_PAGE_SIZE, GUIDE_TARGETS } from "./reviewHome.constants";
import { useSessionLink } from "../shared/useSessionLink";

/**
 * Where the cards come from: one row per video lesson, exam and the learner's own words, then one per
 * video they study on their own, each with a button to review just it.
 */
export function DeckList({ decks }: { decks: readonly ReviewDeck[] }) {
  const t = useTranslations("learnerReview.decks"),
    tReview = useTranslations("learnerReview");
  const videos = decks.filter((deck) => deck.kind === DECK_KINDS.VIDEO);
  const others = decks.filter((deck) => deck.kind !== DECK_KINDS.VIDEO);
  return (
    <section
      id={GUIDE_TARGETS.DECKS}
      aria-label={t("label")}
      className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-5"
    >
      <div>
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <p className="mt-1 text-sm text-fg-muted">{t("note")}</p>
      </div>
      {!decks.length ? <EmptyState title={t("emptyTitle")} description={t("emptyNote")} /> : null}
      {others.length ? <DeckRows decks={others} /> : null}
      {videos.length ? (
        <div className="flex min-w-0 flex-col gap-1 border-t border-border pt-4">
          <h3 className="text-sm font-semibold">{tReview("videoDecks")}</h3>
          <DeckRows decks={videos} />
        </div>
      ) : null}
    </section>
  );
}

function DeckRows({ decks }: { decks: readonly ReviewDeck[] }) {
  const sessionLink = useSessionLink();
  const t = useTranslations("learnerReview.decks"),
    deckLabel = useDeckLabel();
  return (
    <PagedList items={decks} pageSize={DECK_PAGE_SIZE}>
      {(page) => (
        <ul className="divide-y divide-border">
          {page.map((deck) => (
            <li key={deck.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium break-words">{deckLabel(deck)}</p>
                <p className="mt-0.5 text-xs text-fg-muted">
                  {t("counts", { due: deck.due, fresh: deck.fresh, total: deck.total })}
                </p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                label={t("review")}
                isDisabled={!deck.due && !deck.fresh}
                {...sessionLink(LEARNING_ROUTES.reviewSession(deck.id))}
              />
            </li>
          ))}
        </ul>
      )}
    </PagedList>
  );
}
