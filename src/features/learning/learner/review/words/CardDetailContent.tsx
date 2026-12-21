"use client";

import { useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  REVIEW_ACTIONS,
  REVIEW_CARD_TYPES,
  REVIEW_STATES,
  isPartOfSpeech,
} from "@/entities/learning/review/review.constants";
import { findReviewCard, studyDayOf } from "@/entities/learning/review/review.selectors";
import { reviewDecks } from "@/entities/learning/review/review.stats";
import { isTopicFilter } from "@/entities/learning/review/review.topics";
import { NO_TOPIC, TOPIC_CHOICES } from "@/entities/learning/review/review.topics.constants";
import { cardDayMarks, cardLogs } from "@/entities/learning/review/review.words";
import { sentenceAttempts } from "@/entities/learning/videoPractice/videoPractice.selectors";
import { useReturnLink } from "@/features/learning/hooks/useReturnLink";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { hasReadings } from "@/entities/learning/videoStudy/videoStudy.pronunciation";
import { useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { LEARNING_ROUTES, REVIEW_TOPIC_PARAM } from "@/shared/constants/routes/learning.routes";
import { formatDateTime } from "@/shared/lib/format";
import { ArrowLeft, ExternalLink } from "@/ui/icons/lucide";
import { RATING_BADGES } from "../home/reviewHome.constants";
import { sentenceVideoHref } from "../shared/sentenceVideoHref";
import { SOURCE_LINK_KINDS, sourceLinkOf } from "../shared/sourceLink";
import { SentenceText } from "../shared/SentenceText";
import { useDeckLabel } from "../shared/useDeckLabel";
import { useIntervalText } from "../shared/useIntervalText";
import { useReviewLearner } from "../shared/useReviewLearner";
import { CardDayMarks } from "./CardDayMarks";
import { TopicSelector } from "./topics/TopicSelector";
import { useMoveToTopic } from "./topics/useMoveToTopic";
import { SentenceCardSections } from "./SentenceCardSections";
import { IntervalChart } from "./IntervalChart";
import { CONFIRM_DIALOG_WIDTH, STATE_BADGES } from "./wordList.constants";

const HISTORY_PAGE_SIZE = 8;

/** One card: both faces, its meaning and note to edit, the sentences it came from and every answer given. */
export function CardDetailContent({ cardId }: { cardId: string }) {
  const t = useTranslations("learnerReview.card"),
    tTopics = useTranslations("learnerReview.topics"),
    params = useSearchParams(),
    learner = useReviewLearner();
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
  const card = learner ? findReviewCard(learner.store, learner.learnerId, cardId) : undefined;
  // Another learner's card reads as missing, the same answer the backend gives.
  if (!learner || !card)
    return (
      <div className="flex min-w-0 flex-col gap-6">
        {back}
        <EmptyState
          title={t("notFoundTitle")}
          description={t("notFoundNote")}
          actions={<Button variant="secondary" label={t("toList")} href={LEARNING_ROUTES.reviewWords} />}
        />
      </div>
    );
  return (
    <CardDetail
      key={`${card.id}:${card.revision}`}
      cardId={cardId}
      back={back}
      listHref={listHref}
      learner={learner}
    />
  );
}

function CardDetail({
  cardId,
  back,
  listHref,
  learner,
}: {
  cardId: string;
  back: ReactNode;
  listHref: string;
  learner: NonNullable<ReturnType<typeof useReviewLearner>>;
}) {
  const t = useTranslations("learnerReview.card"),
    tStates = useTranslations("learnerReview.states"),
    tDecks = useTranslations("learnerReview.decks"),
    deckLabel = useDeckLabel(),
    tRatings = useTranslations("learnerReview.session.ratings"),
    tPos = useTranslations("learnerReview.session.pos"),
    locale = useLocale() as Locale,
    router = useRouter(),
    intervalText = useIntervalText(),
    tTopics = useTranslations("learnerReview.topics"),
    moveToTopic = useMoveToTopic(),
    linkBack = useReturnLink();
  const { preview, store, learnerId, now, zone } = learner;
  const card = findReviewCard(store, learnerId, cardId);
  const [meaning, setMeaning] = useState(card?.meaning ?? "");
  const [note, setNote] = useState(card?.note ?? "");
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!card) return null;

  const logs = cardLogs(store, learnerId, card.id);
  const deck = reviewDecks(store, learnerId, now, zone).find((item) => item.id === card.deckId);
  const suspended = card.state === REVIEW_STATES.SUSPENDED;
  const changed = meaning.trim() !== card.meaning || note.trim() !== card.note;

  function save() {
    const result = preview.editCard(card?.id ?? cardId, { meaning, note });
    setFailed(!result.ok);
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {back}
      <header className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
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
            onClick={() =>
              preview.actOnCard(card.id, suspended ? REVIEW_ACTIONS.RESUME : REVIEW_ACTIONS.SUSPEND)
            }
          />
          <Button
            size="sm"
            variant="secondary"
            label={t("reset")}
            onClick={() => preview.actOnCard(card.id, REVIEW_ACTIONS.RESET)}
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
                <p className="text-xs text-fg-muted">{partOfSpeechLabel(card.partOfSpeech, tPos)}</p>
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
                  onChange={(topic) => moveToTopic([card.id], topic)}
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
              onChange={setMeaning}
              autoComplete="off"
              isRequired
            />
            <TextArea
              label={t("note")}
              placeholder={t("notePlaceholder")}
              value={note}
              onChange={setNote}
              isOptional
            />
            {failed ? (
              <p role="alert" className="text-sm text-fg-muted">
                {t("saveFailed")}
              </p>
            ) : null}
            <span className="self-start">
              <Button
                variant="primary"
                label={t("save")}
                isDisabled={!changed || !meaning.trim()}
                onClick={save}
              />
            </span>
          </section>

          {card.sentence ? (
            <SentenceCardSections
              sentence={card.sentence}
              href={sentenceVideoHref(card)}
              attempts={sentenceAttempts(store, learnerId, card.sentence.videoId, card.sentence.textKey)}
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
                    const link = sourceLinkOf(store, learnerId, source);
                    return (
                      <li
                        key={`${source.keyTermId ?? source.lessonId}:${source.text}`}
                        className="flex min-w-0 flex-col gap-1"
                      >
                        {source.text ? <SentenceText text={source.text} word={card.surface} /> : null}
                        {link?.kind === SOURCE_LINK_KINDS.VIDEO ? (
                          <span className="self-start">
                            <Button
                              size="sm"
                              variant="ghost"
                              label={t("watchInVideo")}
                              href={link.href}
                              // The lesson page carries the video player's security headers, which only a new document picks up.
                              target="_blank"
                              icon={<Icon icon={ExternalLink} size="sm" />}
                            />
                          </span>
                        ) : null}
                        {link?.kind === SOURCE_LINK_KINDS.EXAM ? (
                          link.href ? (
                            <span className="self-start">
                              <Button
                                size="sm"
                                variant="ghost"
                                label={t("fromExam", { title: link.title })}
                                href={linkBack(link.href)}
                              />
                            </span>
                          ) : (
                            <p className="text-sm text-fg-muted">{t("fromExam", { title: link.title })}</p>
                          )
                        ) : null}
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
            <CardDayMarks marks={cardDayMarks(logs, zone)} today={studyDayOf(now, zone)} />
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
          preview.actOnCards([card.id], REVIEW_ACTIONS.DELETE);
          router.push(listHref);
        }}
      />
    </div>
  );
}

function partOfSpeechLabel(value: string, t: (key: "noun" | "verb" | "adj" | "adv") => string): string {
  return isPartOfSpeech(value) ? t(value) : value;
}
