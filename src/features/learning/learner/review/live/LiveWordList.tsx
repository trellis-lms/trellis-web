"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import {
  ALL_FILTER,
  REVIEW_ACTIONS,
  REVIEW_CARD_TYPES,
  TOPIC_SORTS,
} from "@/entities/learning/review/review.constants";
import {
  toCardListQuery,
  toReviewCard,
  toReviewDeck,
  toWireAction,
  toWordTopic,
} from "@/entities/learning/review/review.mappers";
import {
  useCardAction,
  useReviewCards,
  useReviewDecks,
  useReviewToday,
  useReviewTopics,
  useReviewTotals,
} from "@/entities/learning/review/review.queries";
import {
  isTopicFilter,
  isWordTopic,
  sortTopicGroups,
  topicMatches,
} from "@/entities/learning/review/review.topics";
import { NO_TOPIC } from "@/entities/learning/review/review.topics.constants";
import type {
  ReviewAction,
  TopicFilter,
  TopicGroup,
  TopicSort,
  WordFilter,
  WordTopic,
} from "@/entities/learning/review/review.types";
import { DEFAULT_WORD_FILTER } from "@/entities/learning/review/review.words";
import { useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useAppToast } from "@/shared/hooks/useAppToast";
import {
  LEARNING_ROUTES,
  REVIEW_TOPIC_PARAM,
  REVIEW_VIEW_LIST,
  REVIEW_VIEW_PARAM,
} from "@/shared/constants/routes/learning.routes";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { ArrowLeft } from "@/ui/icons/lucide";
import { useDeckLabel } from "../shared/useDeckLabel";
import { useSessionLink } from "../shared/useSessionLink";
import { BulkBar } from "../words/BulkBar";
import { TopicBoardView } from "../words/topics/TopicBoard";
import { useMoveToTopic } from "../words/topics/useMoveToTopic";
import { WordFilters } from "../words/WordFilters";
import { WordRows, wordRowOf } from "../words/WordRows";
import { WordTotalsView } from "../words/WordTotals";

const VIEWS = { TOPICS: "topics", LIST: "list" } as const;
const LIST_PAGE = 20;
/** The board lists unsorted words and search hits from one read each; it pages them itself. */
const BOARD_READ = 100;

/** The learner's words and sentences on the backend, by topic or as one list read in pages. */
export function LiveWordList() {
  const t = useTranslations("learnerReview.wordList"),
    tTopics = useTranslations("learnerReview.topics"),
    tLive = useTranslations("learnerReview.live"),
    tRoot = useTranslations(),
    router = useRouter(),
    params = useSearchParams();
  const [forgetfulOnly, setForgetfulOnly] = useState(false);
  const param = params.get(REVIEW_TOPIC_PARAM);
  const topic = isTopicFilter(param) ? param : "";
  const isList = Boolean(topic) || params.get(REVIEW_VIEW_PARAM) === REVIEW_VIEW_LIST;
  const totals = useReviewTotals();
  const queue = useReviewToday();
  const hasCards = (totals.data?.total ?? 0) > 0;

  let body;
  if (totals.isError) {
    body = (
      <ErrorState
        title={tLive("loadFailed")}
        description={getApiErrorMessage(totals.error, tRoot)}
        retryLabel={tLive("retry")}
        onRetry={() => void totals.refetch()}
      />
    );
  } else if (!totals.data) {
    body = <Skeleton className="h-96 w-full rounded-card" aria-label={tLive("loading")} />;
  } else if (!hasCards) {
    body = (
      <EmptyState
        title={t("emptyTitle")}
        description={t("emptyNote")}
        actions={<Button variant="primary" label={t("openVideo")} href={VIDEO_STUDY_ROUTES.library} />}
      />
    );
  } else {
    const counts = queue.data?.counts;
    body = (
      <>
        {!topic ? (
          <WordTotalsView
            total={totals.data.total}
            due={counts ? counts.newCards + counts.learning + counts.reviews : 0}
            known={totals.data.mature}
            forgetful={totals.data.forgetful}
            isForgetful={isList && forgetfulOnly}
            onForgetful={() => {
              setForgetfulOnly(!(isList && forgetfulOnly));
              if (!isList) router.replace(LEARNING_ROUTES.reviewWordList);
            }}
          />
        ) : null}
        {isList ? (
          <LiveWordTable
            key={topic}
            topic={topic}
            languages={totals.data.languages}
            forgetfulOnly={forgetfulOnly}
            onForgetfulOnly={setForgetfulOnly}
          />
        ) : (
          <LiveTopicBoard languages={totals.data.languages} />
        )}
      </>
    );
  }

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
      {body}
    </div>
  );
}

/** Every card, or one topic's, read in pages: filters and sort go to the server, bulk actions to the ticked rows. */
function LiveWordTable({
  topic,
  languages,
  forgetfulOnly,
  onForgetfulOnly,
}: {
  topic: TopicFilter | "";
  languages: readonly string[];
  forgetfulOnly: boolean;
  onForgetfulOnly: (forgetfulOnly: boolean) => void;
}) {
  const t = useTranslations("learnerReview.wordList"),
    tDecks = useTranslations("learnerReview.decks"),
    tTopics = useTranslations("learnerReview.topics"),
    tLive = useTranslations("learnerReview.live"),
    tCard = useTranslations("learnerReview.card"),
    tRoot = useTranslations(),
    router = useRouter(),
    sessionLink = useSessionLink(),
    moveToTopic = useMoveToTopic(),
    deckLabel = useDeckLabel(),
    toast = useAppToast();
  const [ownFilter, setFilter] = useState<WordFilter>(DEFAULT_WORD_FILTER);
  const [picked, setPicked] = useState<readonly string[]>([]);
  const filter: WordFilter = { ...ownFilter, topic, forgetfulOnly };
  const cards = useReviewCards({ ...toCardListQuery(filter), first: LIST_PAGE });
  const decks = (useReviewDecks().data ?? []).map(toReviewDeck);
  const sessionTopic = isWordTopic(topic) ? topic : null;
  const topics = useReviewTopics(filter.language || undefined);
  const act = useCardAction();
  const deckTitles = new Map(decks.map((deck) => [deck.id, deckLabel(deck)]));
  const items = (cards.data?.pages ?? []).flatMap((page) => page.items).map(toReviewCard);
  // A card deleted or filtered away is dropped from the selection here, so a bulk action never reaches it.
  const visible = new Set(items.map((card) => card.id));
  const selected = picked.filter((id) => visible.has(id));
  const selectedSet = new Set(selected);
  const wordIds = new Set(
    items.flatMap((card) => (card.cardType === REVIEW_CARD_TYPES.WORD ? [card.id] : [])),
  );
  const today = sessionTopic
    ? (topics.data?.topics.find((item) => toWordTopic(item.topic) === sessionTopic)?.today ?? 0)
    : 0;

  function toggle(ids: readonly string[], checked: boolean) {
    setPicked((current) =>
      checked ? [...new Set([...current, ...ids])] : current.filter((id) => !ids.includes(id)),
    );
  }

  function apply(action: ReviewAction) {
    act.mutate(
      { cardIds: selected, action: toWireAction(action) },
      {
        onSuccess: () => {
          if (action === REVIEW_ACTIONS.BURY) toast({ body: tCard("buried") });
        },
        onError: () => toast({ body: tLive("actionFailed"), tone: TOAST_TONES.ERROR }),
      },
    );
    setPicked([]);
  }

  function changeFilter(next: WordFilter) {
    setFilter(next);
    onForgetfulOnly(next.forgetfulOnly);
    if (next.topic !== topic)
      router.replace(next.topic ? LEARNING_ROUTES.reviewTopic(next.topic) : LEARNING_ROUTES.reviewWordList);
  }

  let list;
  if (cards.isError) {
    list = (
      <ErrorState
        title={tLive("loadFailed")}
        description={getApiErrorMessage(cards.error, tRoot)}
        retryLabel={tLive("retry")}
        onRetry={() => void cards.refetch()}
      />
    );
  } else if (cards.isPending) {
    list = <Skeleton className="h-72 w-full rounded-card" aria-label={tLive("loading")} />;
  } else if (!items.length) {
    list = (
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
    );
  } else {
    const pageSelected = items.filter((card) => selectedSet.has(card.id)).length;
    list = (
      <section aria-label={t("listLabel")} className="flex min-w-0 flex-col gap-3">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
          <CheckboxInput
            size="sm"
            label={t("selectPage")}
            value={pageSelected === items.length ? true : pageSelected ? "indeterminate" : false}
            onChange={(checked) =>
              toggle(
                items.map((card) => card.id),
                checked,
              )
            }
          />
        </div>
        <WordRows
          rows={items.map((card) => wordRowOf(card, deckTitles.get(card.deckId) ?? tDecks("own")))}
          selected={selectedSet}
          topic={topic}
          onToggle={(id, checked) => toggle([id], checked)}
        />
        {cards.hasNextPage ? (
          <span className="self-center">
            <Button
              variant="secondary"
              label={tLive("more")}
              isLoading={cards.isFetchingNextPage}
              onClick={() => void cards.fetchNextPage()}
            />
          </span>
        ) : null}
      </section>
    );
  }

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
                language: filter.language || undefined,
              }),
            )}
          />
        </span>
      ) : null}
      <WordFilters filter={filter} decks={decks} languages={languages} onChange={changeFilter} />
      {selected.length ? (
        <BulkBar
          count={selected.length}
          canMove={selected.some((id) => wordIds.has(id))}
          decks={decks}
          onAction={apply}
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
      {list}
    </>
  );
}

/** The topic board on the backend: the tiles carry counts; matching and unsorted words are read in one page each. */
function LiveTopicBoard({ languages }: { languages: readonly string[] }) {
  const t = useTranslations("learnerReview.topics"),
    locale = useLocale() as Locale;
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState<string>(ALL_FILTER);
  const [sort, setSort] = useState<TopicSort>(TOPIC_SORTS.WORDS);
  const chosen = language === ALL_FILTER ? undefined : language;
  const search = query.trim();
  const topics = useReviewTopics(chosen);
  const nameOf = (topic: WordTopic) => t(`names.${topic}`);
  const groups: TopicGroup[] = sortTopicGroups(
    (topics.data?.topics ?? [])
      .map((item) => ({
        topic: toWordTopic(item.topic),
        words: [],
        count: item.count,
        today: item.today,
        known: item.known,
        latestAt: item.latestAt,
        languages: item.languages,
      }))
      .filter(({ topic }) => !search || topicMatches(nameOf(topic), search)),
    sort,
    nameOf,
    locale,
  );
  const words = { cardType: "WORD" as const, first: BOARD_READ, ...(chosen ? { language: chosen } : {}) };
  const found = useReviewCards({ ...words, q: search, sort: "NAME" });
  const unsorted = useReviewCards({ ...words, topic: "NONE", sort: "ADDED" });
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
      found={search ? (found.data?.pages[0]?.items ?? []).map(toReviewCard) : []}
      unsorted={search ? [] : (unsorted.data?.pages[0]?.items ?? []).map(toReviewCard)}
    />
  );
}
