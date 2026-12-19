"use client";

import { useState, type KeyboardEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { EXAM_QUESTION_TYPES as Q } from "@/entities/learning/examText/examText.constants";
import { shuffled, type ExamFlashcard } from "@/entities/learning/examText/examText.flashcards";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  RotateCcw,
  Shuffle,
  TriangleAlert,
  Trophy,
} from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { FLASHCARD_KEYS as K, FLASHCARD_RATINGS as R, type FlashcardRating } from "./examBuilder.constants";

export function ExamFlashcardDeck({
  cards,
  skipped,
  onFix,
  onSave,
  onBack,
  onKnown,
}: {
  cards: ExamFlashcard[];
  skipped: number;
  onFix: () => void;
  onSave: (count: number) => void;
  onBack: () => void;
  onKnown?: () => void;
}) {
  const t = useTranslations("examBuilder.flashcards");
  const [order, setOrder] = useState(() => cards.map((card) => card.key));
  const [index, setIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [ratings, setRatings] = useState<ReadonlyMap<string, FlashcardRating>>(new Map());

  const byKey = new Map(cards.map((card) => [card.key, card]));
  const deck = order.flatMap((key) => byKey.get(key) ?? []);
  const card = deck[index];
  const rated = deck.filter((item) => ratings.has(item.key)).length;
  const known = deck.filter((item) => ratings.get(item.key) === R.KNOWN).length;
  const again = rated - known;
  const isDone = deck.length > 0 && rated === deck.length;

  const go = (next: number) => {
    setIndex(Math.min(deck.length - 1, Math.max(0, next)));
    setIsFlipped(false);
  };
  const rate = (rating: FlashcardRating) => {
    if (!card || !isFlipped) return;
    const next = new Map(ratings).set(card.key, rating);
    if (rating === R.KNOWN && ratings.get(card.key) !== R.KNOWN) onKnown?.();
    setRatings(next);
    const upcoming = deck.findIndex((item, at) => at > index && !next.has(item.key));
    const wrapped = upcoming >= 0 ? upcoming : deck.findIndex((item) => !next.has(item.key));
    if (wrapped >= 0) go(wrapped);
    else setIsFlipped(false);
  };
  const restart = (keys: string[], shuffle = false) => {
    setOrder(shuffle ? shuffled(keys) : keys);
    setRatings(new Map());
    setIndex(0);
    setIsFlipped(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.metaKey || event.ctrlKey || event.altKey || isDone) return;
    if (event.key === K.FLIP && event.target === event.currentTarget) setIsFlipped((value) => !value);
    else if (event.key === K.PREVIOUS) go(index - 1);
    else if (event.key === K.NEXT) go(index + 1);
    else if (event.key === K.AGAIN) rate(R.AGAIN);
    else if (event.key === K.KNOWN) rate(R.KNOWN);
    else return;
    event.preventDefault();
  };

  if (!cards.length)
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center bg-surface-sunken p-6">
        <EmptyState
          icon={<Icon icon={Layers} size="lg" />}
          title={t("emptyTitle")}
          description={t("emptyDescription", { skipped })}
          actions={<Button variant="primary" label={t("backToEdit")} onClick={skipped ? onFix : onBack} />}
        />
      </div>
    );

  return (
    <section
      aria-label={t("label")}
      tabIndex={-1}
      // The deck owns the keyboard while it is open, so its shortcuts work without a click first.
      autoFocus
      onKeyDown={onKeyDown}
      className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-surface-sunken outline-none"
    >
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 md:py-10">
        {skipped ? (
          <div className="flex flex-wrap items-center gap-3 rounded-control bg-warning-subtle px-3 py-2 text-sm text-fg">
            <Icon icon={TriangleAlert} size="sm" className="shrink-0 text-warning" />
            <span className="min-w-0 flex-1">{t("skipped", { count: skipped })}</span>
            <Button size="sm" variant="secondary" label={t("fix")} onClick={onFix} />
          </div>
        ) : null}

        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold text-fg tabular-nums">
              {isDone
                ? t("doneCount", { count: deck.length })
                : t("progress", { current: index + 1, total: deck.length })}
            </span>
            <span className="flex flex-wrap items-center gap-3 text-sm tabular-nums">
              <span className="flex items-center gap-1.5 text-success">
                <Icon icon={Check} size="sm" />
                {t("knownCount", { count: known })}
              </span>
              <span className="flex items-center gap-1.5 text-warning">
                <Icon icon={RotateCcw} size="sm" />
                {t("againCount", { count: again })}
              </span>
              <Button
                size="sm"
                variant="ghost"
                label={t("shuffle")}
                icon={<Icon icon={Shuffle} size="sm" />}
                onClick={() => restart(order, true)}
              />
            </span>
          </div>
          <ProgressBar
            label={t("progressLabel")}
            isLabelHidden
            variant="success"
            value={rated}
            max={deck.length}
          />
        </div>

        {isDone ? (
          <div className="flex flex-col items-center gap-6 rounded-card border border-border bg-surface px-6 py-10 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-success-subtle text-success">
              <Icon icon={Trophy} size="lg" />
            </span>
            <span className="flex flex-col gap-2">
              <span className="text-xl font-semibold text-fg">{t("doneTitle")}</span>
              <span className="text-sm text-fg-muted">
                {t("doneDescription", { known, total: deck.length })}
              </span>
            </span>
            <span className="grid w-full max-w-sm grid-cols-2 gap-3">
              <span className="rounded-control bg-success-subtle px-3 py-3">
                <span className="block text-2xl font-semibold text-success tabular-nums">{known}</span>
                <span className="text-xs text-fg-muted">{t("known")}</span>
              </span>
              <span className="rounded-control bg-warning-subtle px-3 py-3">
                <span className="block text-2xl font-semibold text-warning tabular-nums">{again}</span>
                <span className="text-xs text-fg-muted">{t("again")}</span>
              </span>
            </span>
            <span className="flex flex-wrap justify-center gap-2">
              {again ? (
                <Button
                  variant="primary"
                  label={t("reviewAgain", { count: again })}
                  icon={<Icon icon={RotateCcw} size="sm" />}
                  onClick={() =>
                    restart(deck.filter((item) => ratings.get(item.key) === R.AGAIN).map((item) => item.key))
                  }
                />
              ) : null}
              <Button
                variant={again ? "secondary" : "primary"}
                label={t("restart")}
                onClick={() => restart(cards.map((item) => item.key))}
              />
              <Button variant="secondary" label={t("save")} onClick={() => onSave(cards.length)} />
            </span>
          </div>
        ) : card ? (
          <>
            <FlipCard card={card} isFlipped={isFlipped} onFlip={() => setIsFlipped((value) => !value)} />

            <div className="flex items-center justify-between gap-3">
              <IconButton
                variant="secondary"
                label={t("previous")}
                tooltip={t("previous")}
                isDisabled={index === 0}
                icon={<Icon icon={ChevronLeft} size="sm" />}
                onClick={() => go(index - 1)}
              />
              {isFlipped ? (
                <span className="flex flex-1 justify-center gap-2">
                  <Button
                    variant="secondary"
                    label={t("again")}
                    icon={<Icon icon={RotateCcw} size="sm" />}
                    onClick={() => rate(R.AGAIN)}
                  />
                  <Button
                    variant="primary"
                    label={t("known")}
                    icon={<Icon icon={Check} size="sm" />}
                    onClick={() => rate(R.KNOWN)}
                  />
                </span>
              ) : (
                <span className="flex flex-1 justify-center">
                  <Button variant="primary" label={t("flip")} onClick={() => setIsFlipped(true)} />
                </span>
              )}
              <IconButton
                variant="secondary"
                label={t("next")}
                tooltip={t("next")}
                isDisabled={index === deck.length - 1}
                icon={<Icon icon={ChevronRight} size="sm" />}
                onClick={() => go(index + 1)}
              />
            </div>
            <p className="hidden text-center text-xs text-fg-subtle md:block">{t("shortcuts")}</p>
          </>
        ) : null}
      </div>
    </section>
  );
}

/** A card that turns over in 3D: the question on the front, the answer key on the back. */
export function FlipCard({
  card,
  isFlipped,
  onFlip,
}: {
  card: ExamFlashcard;
  isFlipped: boolean;
  onFlip: () => void;
}) {
  const t = useTranslations("examBuilder.flashcards");
  return (
    <button
      type="button"
      aria-pressed={isFlipped}
      aria-label={isFlipped ? t("showQuestion") : t("showAnswer")}
      onClick={onFlip}
      className="group w-full rounded-card text-left outline-none perspective-distant focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span
        className={cn(
          "grid transition-transform duration-slow transform-3d motion-reduce:transition-none",
          isFlipped && "rotate-y-180",
        )}
      >
        <CardFace card={card} isBack={false} />
        <CardFace card={card} isBack />
      </span>
    </button>
  );
}

function CardFace({ card, isBack }: { card: ExamFlashcard; isBack: boolean }) {
  const t = useTranslations("examBuilder");
  return (
    <span
      className={cn(
        "col-start-1 row-start-1 flex min-h-80 flex-col gap-5 rounded-card border bg-surface p-6 backface-hidden md:p-8",
        isBack ? "rotate-y-180 border-success" : "border-border group-hover:border-border-strong",
      )}
    >
      <span className="flex flex-wrap items-center justify-between gap-2 text-xs text-fg-muted">
        <span className="flex min-w-0 items-center gap-2">
          <span className="rounded-control bg-surface-sunken px-2 py-1 font-semibold text-fg">
            {t("question.number", { number: card.number })}
          </span>
          {card.section ? <span className="truncate">{card.section}</span> : null}
        </span>
        <span className={isBack ? "font-semibold text-success" : undefined}>
          {isBack ? t("flashcards.answer") : t(`types.${card.type}`)}
        </span>
      </span>

      <span className="text-xl leading-snug font-semibold break-words whitespace-pre-wrap text-fg">
        {card.prompt}
      </span>

      {card.type === Q.FILL_BLANK ? (
        isBack ? (
          <span className="rounded-control bg-success-subtle px-4 py-3 text-lg font-semibold text-success">
            {card.answer}
          </span>
        ) : (
          <span className="text-sm text-fg-muted">{t("flashcards.fillHint")}</span>
        )
      ) : (
        <span className="flex flex-col gap-2">
          {card.choices.map((choice) => {
            const isStatement = card.type === Q.TRUE_FALSE;
            const isHighlighted = isBack && (choice.isCorrect || isStatement);
            return (
              <span
                key={choice.letter}
                className={cn(
                  "flex items-center gap-3 rounded-control border px-3 py-2 text-sm",
                  isBack && !isStatement && !choice.isCorrect
                    ? "border-transparent text-fg-subtle"
                    : isHighlighted && choice.isCorrect
                      ? "border-success bg-success-subtle text-fg"
                      : "border-border text-fg",
                )}
              >
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-sunken text-xs font-semibold text-fg-muted">
                  {choice.letter}
                </span>
                <span className="min-w-0 flex-1 break-words">{choice.text}</span>
                {isBack && isStatement ? (
                  <span
                    className={cn(
                      "rounded-control px-2 py-0.5 text-xs font-semibold",
                      choice.isCorrect ? "bg-success text-on-brand" : "bg-danger-subtle text-danger",
                    )}
                  >
                    {t(choice.isCorrect ? "question.true" : "question.false")}
                  </span>
                ) : isBack && choice.isCorrect ? (
                  <Icon icon={Check} size="sm" className="shrink-0 text-success" />
                ) : null}
              </span>
            );
          })}
        </span>
      )}

      {isBack && card.explanation ? (
        <span className="rounded-control bg-surface-sunken px-4 py-3 text-sm text-fg">
          <span className="mb-1 block font-semibold text-fg-muted">{t("question.explanation")}</span>
          <span className="whitespace-pre-wrap">{card.explanation}</span>
        </span>
      ) : null}

      {!isBack ? <span className="mt-auto text-xs text-fg-subtle">{t("flashcards.flipHint")}</span> : null}
    </span>
  );
}
