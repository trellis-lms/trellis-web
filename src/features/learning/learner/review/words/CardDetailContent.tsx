"use client";

import { useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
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
import { findReviewCard } from "@/entities/learning/review/review.selectors";
import { reviewDecks } from "@/entities/learning/review/review.stats";
import { isTopicFilter } from "@/entities/learning/review/review.topics";
import { NO_TOPIC, TOPIC_CHOICES } from "@/entities/learning/review/review.topics.constants";
import { cardLogs } from "@/entities/learning/review/review.words";
import { sentenceAttempts } from "@/entities/learning/videoPractice/videoPractice.selectors";
import { useCardReading } from "@/features/learning/learner/practice/pronunciation/useCardReading";
import { useRouter } from "@/i18n/navigation";
import { LEARNING_ROUTES, REVIEW_TOPIC_PARAM } from "@/shared/constants/routes/learning.routes";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { ArrowLeft, ExternalLink } from "@/ui/icons/lucide";
import { sentenceVideoHref } from "../shared/sentenceVideoHref";
import { lessonHref } from "../shared/lessonHref";
import { SentenceText } from "../shared/SentenceText";
import { useDeckLabel } from "../shared/useDeckLabel";
import { useReviewLearner } from "../shared/useReviewLearner";
import { TopicSelector } from "./topics/TopicSelector";
import { useMoveToTopic } from "./topics/useMoveToTopic";
import { SentenceCardSections } from "./SentenceCardSections";
import { CardHistory } from "./CardHistory";
import { CONFIRM_DIALOG_WIDTH, STATE_BADGES } from "./wordList.constants";
import { TrailName } from "@/shared/navigation/TrailName";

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
    tPos = useTranslations("learnerReview.session.pos"),
    router = useRouter(),
    tTopics = useTranslations("learnerReview.topics"),
    moveToTopic = useMoveToTopic(),
    toast = useAppToast();
  const { preview, store, learnerId, now, zone } = learner;
  const card = findReviewCard(store, learnerId, cardId);
  const [meaning, setMeaning] = useState(card?.meaning ?? "");
  const [note, setNote] = useState(card?.note ?? "");
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  const reading = useCardReading(card?.pronunciation ?? [], card?.language ?? "");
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
            onClick={() =>
              preview.actOnCard(card.id, suspended ? REVIEW_ACTIONS.RESUME : REVIEW_ACTIONS.SUSPEND)
            }
          />
          {suspended ? null : (
            <Button
              size="sm"
              variant="secondary"
              label={t("bury")}
              onClick={() => {
                preview.actOnCard(card.id, REVIEW_ACTIONS.BURY);
                toast({ body: t("buried") });
              }}
            />
          )}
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
              {reading ? <p className="text-sm text-fg-muted">{reading}</p> : null}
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
                    const href = lessonHref(store, learnerId, source);
                    return (
                      <li key={`${source.lessonId}:${source.text}`} className="flex min-w-0 flex-col gap-1">
                        {source.text ? <SentenceText text={source.text} word={card.surface} /> : null}
                        {href ? (
                          <span className="self-start">
                            <Button
                              size="sm"
                              variant="ghost"
                              label={t("watchInVideo")}
                              href={href}
                              // The lesson page carries the video player's security headers, which only a new document picks up.
                              target="_blank"
                              icon={<Icon icon={ExternalLink} size="sm" />}
                            />
                          </span>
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
          <CardHistory card={card} logs={logs} now={now} />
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
