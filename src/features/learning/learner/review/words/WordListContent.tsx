"use client";
import { TOUR_STEP_IDS } from "@/features/onboarding/shared/onboarding.constants";
import { TourLink } from "@/features/onboarding/shared/TourLink";
import { START_GUIDE_ROLES } from "@/entities/instructor/model/startGuide.preview";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { DECK_KINDS, OWN_DECK_ID, REVIEW_CARD_TYPES } from "@/entities/learning/review/review.constants";
import { dayQueue, learnerCards } from "@/entities/learning/review/review.selectors";
import { reviewDecks } from "@/entities/learning/review/review.stats";
import { isTopicFilter, isWordTopic, wordLanguages } from "@/entities/learning/review/review.topics";
import { NO_TOPIC } from "@/entities/learning/review/review.topics.constants";
import type { ReviewAction, TopicFilter, WordFilter } from "@/entities/learning/review/review.types";
import { DEFAULT_WORD_FILTER, filterWords } from "@/entities/learning/review/review.words";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { useRouter } from "@/i18n/navigation";
import {
  LEARNING_ROUTES,
  REVIEW_TOPIC_PARAM,
  REVIEW_VIEW_LIST,
  REVIEW_VIEW_PARAM,
} from "@/shared/constants/routes/learning.routes";
import { ArrowLeft } from "@/ui/icons/lucide";
import { useReviewLearner, type ReviewLearner } from "../shared/useReviewLearner";
import { useSessionLink } from "../shared/useSessionLink";
import { BulkBar } from "./BulkBar";
import { WORD_PAGE_SIZE } from "./wordList.constants";
import { useDeckLabel } from "../shared/useDeckLabel";
import { WordFilters } from "./WordFilters";
import { WordTotals } from "./WordTotals";
import { TopicBoard } from "./topics/TopicBoard";
import { useMoveToTopic } from "./topics/useMoveToTopic";
import { WordRows, wordRowOf } from "./WordRows";

const VIEWS = { TOPICS: "topics", LIST: "list" } as const;

/**
 * The learner's words and sentences, by topic or as one table. The view and the open topic are in the
 * address, so coming back from a card or a review lands where the learner was.
 */
export function WordListContent() {
  const t = useTranslations("learnerReview.wordList"),
    tTopics = useTranslations("learnerReview.topics"),
    router = useRouter(),
    params = useSearchParams(),
    learner = useReviewLearner();
  const [forgetfulOnly, setForgetfulOnly] = useState(false);
  const param = params.get(REVIEW_TOPIC_PARAM);
  const topic = isTopicFilter(param) ? param : "";
  const isList = Boolean(topic) || params.get(REVIEW_VIEW_PARAM) === REVIEW_VIEW_LIST;
  const hasCards = learner ? learnerCards(learner.store, learner.learnerId).length > 0 : false;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex min-w-0 flex-col gap-2">
        {topic ? (
          <span className="self-start">
            <Button
              size="sm"
              variant="ghost"
              label={tTopics("backToAll")}
              icon={<Icon icon={ArrowLeft} size="sm" />}
              href={LEARNING_ROUTES.reviewWords}
            />
          </span>
        ) : null}
        <div className="flex min-w-0 flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold">
              {topic ? (topic === NO_TOPIC ? tTopics("none") : tTopics(`names.${topic}`)) : t("title")}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-fg-muted">
              {topic ? tTopics("topicNote") : isList ? t("description") : tTopics("description")}
            </p>
          </div>
          {hasCards && !topic ? (
            <SegmentedControl
              label={tTopics("viewLabel")}
              value={isList ? VIEWS.LIST : VIEWS.TOPICS}
              onChange={(view) =>
                router.replace(
                  view === VIEWS.LIST ? LEARNING_ROUTES.reviewWordList : LEARNING_ROUTES.reviewWords,
                )
              }
            >
              <SegmentedControlItem value={VIEWS.TOPICS} label={tTopics("viewTopics")} />
              <SegmentedControlItem value={VIEWS.LIST} label={tTopics("viewList")} />
            </SegmentedControl>
          ) : null}
        </div>
      </header>
      {learner && hasCards && !topic ? (
        <WordTotals
          learner={learner}
          isForgetful={isList && forgetfulOnly}
          onForgetful={() => {
            setForgetfulOnly(!(isList && forgetfulOnly));
            if (!isList) router.replace(LEARNING_ROUTES.reviewWordList);
          }}
        />
      ) : null}
      {!learner ? (
        <EmptyState title={t("unavailable")} description={t("unavailableNote")} />
      ) : !hasCards ? (
        <EmptyState
          title={t("emptyTitle")}
          description={t("emptyNote")}
          actions={
            <span className="flex flex-wrap justify-center gap-2">
              <Button variant="primary" label={t("openVideo")} href={LEARNING_ROUTES.assignments} />
              <TourLink role={START_GUIDE_ROLES.STUDENT} stepId={TOUR_STEP_IDS.WORDS} />
            </span>
          }
        />
      ) : isList ? (
        <WordTable
          key={topic}
          learner={learner}
          topic={topic}
          forgetfulOnly={forgetfulOnly}
          onForgetfulOnly={setForgetfulOnly}
        />
      ) : (
        <TopicBoard learner={learner} />
      )}
    </div>
  );
}

/** Every card, or one topic's: filters, sort and numbered pages, with bulk actions on the rows ticked. */
function WordTable({
  learner,
  topic,
  forgetfulOnly,
  onForgetfulOnly,
}: {
  learner: ReviewLearner;
  topic: TopicFilter | "";
  /** Held by the page, because the tile above the list turns it on too. */
  forgetfulOnly: boolean;
  onForgetfulOnly: (forgetfulOnly: boolean) => void;
}) {
  const t = useTranslations("learnerReview.wordList"),
    tDecks = useTranslations("learnerReview.decks"),
    tTopics = useTranslations("learnerReview.topics"),
    router = useRouter(),
    sessionLink = useSessionLink(),
    moveToTopic = useMoveToTopic(),
    deckLabel = useDeckLabel();
  const [ownFilter, setFilter] = useState<WordFilter>(DEFAULT_WORD_FILTER);
  const [picked, setPicked] = useState<readonly string[]>([]);
  const filter: WordFilter = { ...ownFilter, topic, forgetfulOnly };
  const { preview, store, learnerId, now, zone } = learner;
  const cards = learnerCards(store, learnerId);
  const decks = reviewDecks(store, learnerId, now, zone);
  const deckTitles = new Map(decks.map((deck) => [deck.id, deckLabel(deck)]));
  const matches = filterWords(cards, filter);
  // A card deleted or filtered away is dropped from the selection here, so a bulk action never reaches it.
  const visible = new Set(matches.map((card) => card.id));
  const selected = picked.filter((id) => visible.has(id));
  const selectedSet = new Set(selected);
  const wordIds = new Set(
    cards.flatMap((card) => (card.cardType === REVIEW_CARD_TYPES.WORD ? [card.id] : [])),
  );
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

  function changeFilter(next: WordFilter) {
    setFilter(next);
    onForgetfulOnly(next.forgetfulOnly);
    if (next.topic !== topic)
      router.replace(next.topic ? LEARNING_ROUTES.reviewTopic(next.topic) : LEARNING_ROUTES.reviewWordList);
  }

  const sessionTopic = isWordTopic(topic) ? topic : null;
  const language = filter.language || null;
  const today = sessionTopic
    ? dayQueue(store, learnerId, now, { topic: sessionTopic, language, zone }).length
    : 0;

  return (
    <>
      {sessionTopic && today ? (
        <span className="self-start">
          <Button
            variant="primary"
            label={tTopics("reviewCount", { count: today })}
            {...sessionLink(
              LEARNING_ROUTES.reviewSession(undefined, {
                topic: sessionTopic,
                language: language ?? undefined,
              }),
            )}
          />
        </span>
      ) : null}
      <WordFilters filter={filter} decks={decks} languages={wordLanguages(cards)} onChange={changeFilter} />
      {selected.length ? (
        <BulkBar
          count={selected.length}
          canMove={selected.some((id) => wordIds.has(id))}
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
          onTopic={(next) => {
            moveToTopic(
              selected.filter((id) => wordIds.has(id)),
              next,
            );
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
              onClick={() => changeFilter({ ...DEFAULT_WORD_FILTER, topic })}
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
                      value={pageSelected === pageIds.length ? true : pageSelected ? "indeterminate" : false}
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
                    rows={page.map((card) => wordRowOf(card, deckTitles.get(card.deckId) ?? tDecks("own")))}
                    selected={selectedSet}
                    topic={topic}
                    onToggle={(id, checked) => toggle([id], checked)}
                  />
                </>
              );
            }}
          </PagedList>
        </section>
      )}
    </>
  );
}
