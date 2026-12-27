"use client";
import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { shuffled, type ExamFlashcard } from "@/entities/learning/examText/examText.flashcards";
import { FlipCard } from "@/features/learning/shared/games/FlipCard";
import { Check, RotateCcw, Shuffle, Trophy } from "@/ui/icons/lucide";

/**
 * A pass through a released paper as cards: recall the answer, flip, then say whether it came back.
 * A card not yet remembered returns at the end of the pass. Nothing is stored: the saved-word deck
 * owns the spaced schedule, and these cards are the paper itself, read again.
 */
export function ExamCardPractice({ cards }: { cards: ExamFlashcard[] }) {
  const t = useTranslations("learnerReview.games.cards");
  const [queue, setQueue] = useState(() => cards.map((card) => card.key));
  const [known, setKnown] = useState<ReadonlySet<string>>(new Set());
  const [isFlipped, setIsFlipped] = useState(false);
  const byKey = new Map(cards.map((card) => [card.key, card]));
  const current = queue[0] ? byKey.get(queue[0]) : undefined;
  // Rating removes its own buttons; the keyboard goes on to the next card.
  const focusCard = useCallback((card: HTMLDivElement | null) => {
    card?.querySelector("button")?.focus({ preventScroll: true });
  }, []);

  const restart = (order: string[]) => {
    setQueue(order);
    setKnown(new Set());
    setIsFlipped(false);
  };
  const rate = (isKnown: boolean) => {
    if (!queue[0]) return;
    const [head, ...rest] = queue;
    setIsFlipped(false);
    if (isKnown) {
      setKnown(new Set(known).add(head));
      setQueue(rest);
    } else setQueue([...rest, head]);
  };

  if (!current)
    return (
      <div className="flex flex-col items-center gap-4 rounded-card bg-tint-mint px-6 py-10 text-center">
        <span className="flex size-16 items-center justify-center rounded-card bg-success text-on-brand">
          <Icon icon={Trophy} size="lg" />
        </span>
        <p className="text-xl font-semibold">{t("doneTitle")}</p>
        <p className="max-w-md text-sm text-fg-muted">{t("doneNote", { count: cards.length })}</p>
        <Button
          variant="primary"
          label={t("again")}
          icon={<Icon icon={RotateCcw} size="sm" />}
          onClick={() => restart(cards.map((card) => card.key))}
        />
      </div>
    );

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm text-fg-muted">
          {t("progress", { known: known.size, total: cards.length })}
        </span>
        <Button
          size="sm"
          variant="ghost"
          label={t("shuffle")}
          icon={<Icon icon={Shuffle} size="sm" />}
          onClick={() => restart(shuffled(cards).map((card) => card.key))}
        />
      </div>
      <ProgressBar
        label={t("progressLabel")}
        isLabelHidden
        variant="success"
        value={known.size}
        max={cards.length}
      />
      <div key={current.key} ref={focusCard}>
        <FlipCard card={current} isFlipped={isFlipped} onFlip={() => setIsFlipped(!isFlipped)} />
      </div>
      {isFlipped ? (
        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="secondary"
            label={t("notYet")}
            icon={<Icon icon={RotateCcw} size="sm" />}
            onClick={() => rate(false)}
          />
          <Button
            variant="primary"
            label={t("known")}
            icon={<Icon icon={Check} size="sm" />}
            onClick={() => rate(true)}
          />
        </div>
      ) : (
        <p className="text-center text-xs text-fg-muted">{t("flipFirst")}</p>
      )}
    </div>
  );
}
