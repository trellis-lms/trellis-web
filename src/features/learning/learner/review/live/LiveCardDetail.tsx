"use client";

import { useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  REVIEW_ACTIONS,
  REVIEW_CARD_TYPES,
  REVIEW_ERROR_CODES,
  REVIEW_STATES,
  isPartOfSpeech,
} from "@/entities/learning/review/review.constants";
import type { WireCardDetail } from "@/entities/learning/review/review.api";
import {
  toReviewCard,
  toReviewDeck,
  toReviewLogs,
  toWireAction,
} from "@/entities/learning/review/review.mappers";
import {
  useCardAction,
  useEditReviewCard,
  useRemoveWordSource,
  useReviewCard,
  useReviewDecks,
} from "@/entities/learning/review/review.queries";
import { studyDayOf } from "@/entities/learning/review/review.selectors";
import { isTopicFilter } from "@/entities/learning/review/review.topics";
import { NO_TOPIC, TOPIC_CHOICES } from "@/entities/learning/review/review.topics.constants";
import type { ReviewAction } from "@/entities/learning/review/review.types";
import { cardDayMarks } from "@/entities/learning/review/review.words";
import { hasReadings } from "@/entities/learning/videoStudy/videoStudy.pronunciation";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { LEARNING_ROUTES, REVIEW_TOPIC_PARAM } from "@/shared/constants/routes/learning.routes";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { HTTP_STATUS } from "@/shared/constants/http";
import { formatDateTime } from "@/shared/lib/format";
import { viewerTimeZone } from "@/shared/lib/viewerTimeZone";
import { TrailName } from "@/shared/navigation/TrailName";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { ArrowLeft, ExternalLink } from "@/ui/icons/lucide";
import { RATING_BADGES } from "../home/reviewHome.constants";
import { SentenceText } from "../shared/SentenceText";
import { sentenceVideoHref, sourceVideoHref } from "../shared/sentenceVideoHref";
import { useDeckLabel } from "../shared/useDeckLabel";
import { useIntervalText } from "../shared/useIntervalText";
import { CardDayMarks } from "../words/CardDayMarks";
import { IntervalChart } from "../words/IntervalChart";
import { SentenceCardSections } from "../words/SentenceCardSections";
import { TopicSelector } from "../words/topics/TopicSelector";
import { useMoveToTopic } from "../words/topics/useMoveToTopic";
import { CONFIRM_DIALOG_WIDTH, STATE_BADGES } from "../words/wordList.constants";

const HISTORY_PAGE_SIZE = 8;
const NO_ATTEMPTS: readonly never[] = [];

/** Text not saved yet, and the version of the card it was typed over. */
type Draft = { meaning?: string; note?: string; version?: number };

/** One card on the backend: both faces, its meaning and note to edit, its sentences and every answer. */
export function LiveCardDetail({ cardId }: { cardId: string }) {
  const t = useTranslations("learnerReview.card"),
    tTopics = useTranslations("learnerReview.topics"),
    tLive = useTranslations("learnerReview.live"),
    tRoot = useTranslations(),
    params = useSearchParams();
  const detail = useReviewCard(cardId);
  const topic = params.get(REVIEW_TOPIC_PARAM);
  const listHref = isTopicFilter(topic) ? LEARNING_ROUTES.reviewTopic(topic) : LEARNING_ROUTES.reviewWords;
  const back = (
    <span className="self-start">
      <Button
        size="sm"
        variant="ghost"
        label={
          !isTopicFilter(topic) ? t("back") : topic === NO_TOPIC ? tTopics("none") : tTopics(`names.${topic}`)
        }
        icon={<Icon icon={ArrowLeft} size="sm" />}
        href={listHref}
      />
    </span>
  );
  // Another learner's card answers 404, the same as a missing one.
  const isMissing = detail.error instanceof ApiError && detail.error.status === HTTP_STATUS.NOT_FOUND;
  let body;
  if (isMissing)
    body = (
      <EmptyState
        title={t("notFoundTitle")}
        description={t("notFoundNote")}
        actions={<Button variant="secondary" label={t("toList")} href={LEARNING_ROUTES.reviewWords} />}
      />
    );
  else if (detail.isError)
    body = (
      <ErrorState
        title={tLive("loadFailed")}
        description={getApiErrorMessage(detail.error, tRoot)}
        retryLabel={tLive("retry")}
        onRetry={() => void detail.refetch()}
      />
    );
  else if (!detail.data)
    body = <Skeleton className="h-96 w-full rounded-card" aria-label={tLive("loading")} />;
  if (body)
    return (
      <div className="flex min-w-0 flex-col gap-6">
        {back}
        {body}
      </div>
    );
  return detail.data ? (
    <CardDetail key={detail.data.card.id} detail={detail.data} back={back} listHref={listHref} />
  ) : null;
}

function CardDetail({
  detail,
  back,
  listHref,
}: {
  detail: WireCardDetail;
  back: ReactNode;
  listHref: string;
}) {
  const t = useTranslations("learnerReview.card"),
    tStates = useTranslations("learnerReview.states"),
    tDecks = useTranslations("learnerReview.decks"),
    tRatings = useTranslations("learnerReview.session.ratings"),
    tPos = useTranslations("learnerReview.session.pos"),
    tTopics = useTranslations("learnerReview.topics"),
    tLive = useTranslations("learnerReview.live"),
    deckLabel = useDeckLabel(),
    locale = useLocale() as Locale,
    router = useRouter(),
    intervalText = useIntervalText(),
    moveToTopic = useMoveToTopic(),
    toast = useAppToast();
  const card = toReviewCard(detail.card);
  const logs = toReviewLogs(detail);
  // Only what the learner typed: a card reloaded after a change elsewhere never wipes their text.
  const [draft, setDraft] = useState<Draft | null>(null);
  const meaning = draft?.meaning ?? card.meaning;
  const note = draft?.note ?? card.note;
  const [confirming, setConfirming] = useState(false);
  const edit = useEditReviewCard(),
    act = useCardAction(),
    removeSource = useRemoveWordSource();
  const deck = (useReviewDecks().data ?? []).map(toReviewDeck).find((item) => item.id === card.deckId);
  const suspended = card.state === REVIEW_STATES.SUSPENDED;
  const changed = meaning.trim() !== card.meaning || note.trim() !== card.note;
  const editCode = edit.error instanceof ApiError ? edit.error.code : null;
  const zone = viewerTimeZone();

  function type(text: Pick<Draft, "meaning"> | Pick<Draft, "note">) {
    setDraft((previous) => ({ version: card.revision, ...previous, ...text }));
  }

  // Saving again is then the learner's choice: they were told of a change elsewhere, or made it here.
  const rebaseDraft = () =>
    setDraft((previous) => (previous ? { ...previous, version: undefined } : previous));

  function save() {
    edit.mutate(
      {
        id: card.id,
        meaning: meaning.trim(),
        note: note.trim(),
        version: draft?.version ?? card.revision,
      },
      {
        onSuccess: () => setDraft(null),
        onError: (error) => {
          if (error instanceof ApiError && error.code === REVIEW_ERROR_CODES.CARD_VERSION_MISMATCH)
            rebaseDraft();
        },
      },
    );
  }

  function apply(action: ReviewAction, onDone?: () => void) {
    act.mutate(
      { cardIds: [card.id], action: toWireAction(action) },
      {
        onSuccess: () => {
          rebaseDraft();
          onDone?.();
        },
        onError: () => toast({ body: tLive("actionFailed"), tone: TOAST_TONES.ERROR }),
      },
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {back}
      <header className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <TrailName name={card.surface} />
          <h1 className="text-2xl font-semibold break-words">{card.surface}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-fg-muted">
            <Badge variant={STATE_BADGES[card.state]} label={tStates(card.state)} />
            <span>{deck ? deckLabel(deck) : tDecks("own")}</span>
            <span>{t("lapses", { count: card.lapses })}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            label={suspended ? t("resume") : t("suspend")}
            isDisabled={act.isPending}
            onClick={() => apply(suspended ? REVIEW_ACTIONS.RESUME : REVIEW_ACTIONS.SUSPEND)}
          />
          {suspended ? null : (
            <Button
              size="sm"
              variant="secondary"
              label={t("bury")}
              isDisabled={act.isPending}
              onClick={() => apply(REVIEW_ACTIONS.BURY, () => toast({ body: t("buried") }))}
            />
          )}
          <Button
            size="sm"
            variant="secondary"
            label={t("reset")}
            isDisabled={act.isPending}
            onClick={() => apply(REVIEW_ACTIONS.RESET)}
          />
          <Button size="sm" variant="destructive" label={t("delete")} onClick={() => setConfirming(true)} />
        </div>
      </header>

      <div className="grid min-w-0 gap-6 lg:grid-cols-2 lg:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          <section aria-label={t("facesTitle")} className="grid min-w-0 gap-3 sm:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-1 rounded-card border border-border bg-surface p-4">
              <p className="text-xs font-medium text-fg-muted">{t("frontFace")}</p>
              <p className="text-xl font-semibold break-words">{card.surface}</p>
              {hasReadings(card.pronunciation) ? (
                <p className="text-sm text-fg-muted">{card.pronunciation.join(" ")}</p>
              ) : null}
            </div>
            <div className="flex min-w-0 flex-col gap-1 rounded-card border border-border bg-surface p-4">
              <p className="text-xs font-medium text-fg-muted">{t("backFace")}</p>
              <p className="text-xl break-words">{card.meaning}</p>
              {card.partOfSpeech ? (
                <p className="text-xs text-fg-muted">
                  {isPartOfSpeech(card.partOfSpeech) ? tPos(card.partOfSpeech) : card.partOfSpeech}
                </p>
              ) : null}
            </div>
          </section>

          <section
            aria-label={t("editTitle")}
            className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-5"
          >
            <h2 className="text-lg font-semibold">{t("editTitle")}</h2>
            {card.cardType === REVIEW_CARD_TYPES.WORD ? (
              <div className="flex min-w-0 flex-col gap-1">
                <TopicSelector
                  size="md"
                  label={tTopics("label")}
                  placeholder={tTopics("choose")}
                  value={card.topic}
                  onChange={(topic) => moveToTopic([card.id], topic, rebaseDraft)}
                />
                <p className="text-xs text-fg-muted">
                  {!card.topic
                    ? tTopics("notSorted")
                    : card.topicChoice === TOPIC_CHOICES.LEARNER
                      ? tTopics("chosenByYou")
                      : tTopics("sortedForYou")}
                </p>
              </div>
            ) : null}
            <TextInput
              label={t("meaning")}
              value={meaning}
              onChange={(text) => type({ meaning: text })}
              autoComplete="off"
              isRequired
            />
            <TextArea
              label={t("note")}
              placeholder={t("notePlaceholder")}
              value={note}
              onChange={(text) => type({ note: text })}
              isOptional
            />
            {edit.isError ? (
              <p role="alert" className="text-sm text-fg-muted">
                {editCode === REVIEW_ERROR_CODES.CARD_VERSION_MISMATCH
                  ? tLive("editChanged")
                  : t("saveFailed")}
              </p>
            ) : null}
            <span className="self-start">
              <Button
                variant="primary"
                label={t("save")}
                isLoading={edit.isPending}
                isDisabled={!changed || !meaning.trim()}
                onClick={save}
              />
            </span>
          </section>

          {card.sentence ? (
            <SentenceCardSections
              sentence={card.sentence}
              href={sentenceVideoHref(card)}
              attempts={NO_ATTEMPTS}
            />
          ) : (
            <section
              aria-label={t("sourcesTitle")}
              className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-5"
            >
              <h2 className="text-lg font-semibold">{t("sourcesTitle")}</h2>
              {card.sources.length ? (
                <ul className="flex flex-col gap-3">
                  {card.sources.map((source) => {
                    const href = sourceVideoHref(card, source);
                    const sourceId = source.video?.sourceId;
                    return (
                      <li key={sourceId ?? source.text} className="flex min-w-0 flex-col gap-1">
                        {source.text ? <SentenceText text={source.text} word={card.surface} /> : null}
                        <span className="flex flex-wrap gap-2">
                          {href ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              label={t("watchInVideo")}
                              href={href}
                              // The study page carries the video player's security headers, which only a new document picks up.
                              target="_blank"
                              icon={<Icon icon={ExternalLink} size="sm" />}
                            />
                          ) : null}
                          {sourceId && card.sources.length > 1 ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              label={tLive("removeSource")}
                              isDisabled={removeSource.isPending}
                              onClick={() =>
                                removeSource.mutate(
                                  { cardId: card.id, sourceId },
                                  {
                                    onError: () =>
                                      toast({ body: tLive("actionFailed"), tone: TOAST_TONES.ERROR }),
                                  },
                                )
                              }
                            />
                          ) : null}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-sm text-fg-muted">{t("noSources")}</p>
              )}
            </section>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <section
            aria-label={t("chartTitle")}
            className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-5"
          >
            <h2 className="text-lg font-semibold">{t("chartTitle")}</h2>
            <IntervalChart logs={logs} />
          </section>
          <section
            aria-label={t("marksTitle")}
            className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-5"
          >
            <h2 className="text-lg font-semibold">{t("marksTitle")}</h2>
            <CardDayMarks
              marks={cardDayMarks(logs, zone)}
              today={studyDayOf(new Date().toISOString(), zone)}
            />
          </section>
          <section
            aria-label={t("historyTitle", { count: logs.length })}
            className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-5"
          >
            <h2 className="text-lg font-semibold">{t("historyTitle", { count: logs.length })}</h2>
            {logs.length ? (
              <PagedList items={logs.toReversed()} pageSize={HISTORY_PAGE_SIZE}>
                {(page) => (
                  <ul className="divide-y divide-border">
                    {page.map((log) => (
                      <li
                        key={log.clientReviewId}
                        className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                      >
                        <span className="min-w-0 text-fg-muted">
                          {formatDateTime(log.reviewedAt, locale)}
                        </span>
                        <span className="flex shrink-0 items-center gap-3">
                          <Badge variant={RATING_BADGES[log.rating]} label={tRatings(log.rating)} />
                          <span className="text-xs text-fg-muted">
                            {t("intervalAfter", {
                              interval: intervalText(Date.parse(log.dueAfter) - Date.parse(log.reviewedAt)),
                            })}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </PagedList>
            ) : (
              <p className="text-sm text-fg-muted">{t("noHistory")}</p>
            )}
          </section>
        </div>
      </div>

      <AlertDialog
        isOpen={confirming}
        onOpenChange={setConfirming}
        title={t("deleteTitle")}
        description={t("deleteNote", { count: logs.length })}
        actionLabel={t("deleteConfirm")}
        cancelLabel={t("cancel")}
        width={CONFIRM_DIALOG_WIDTH}
        onAction={() => {
          setConfirming(false);
          apply(REVIEW_ACTIONS.DELETE, () => router.push(listHref));
        }}
      />
    </div>
  );
}
