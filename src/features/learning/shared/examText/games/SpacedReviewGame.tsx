"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import type { ExamFlashcard } from "@/entities/learning/examText/examText.flashcards";
import { LEITNER_INTERVALS, type LeitnerCard } from "@/entities/learning/examText/examText.games";
import { CalendarClock, Check, CircleCheck, RotateCcw } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { FlipCard } from "@/features/learning/shared/games/FlipCard";

/**
 * Leitner boxes over the exam's cards: a known card climbs a box and waits longer, a forgotten one
 * drops to box 1. "Next day" moves the mock clock, so the schedule can be seen working.
 */
export function SpacedReviewGame({
  cards,
  schedule,
  today,
  onReview,
  onNextDay,
}: {
  cards: ExamFlashcard[];
  schedule: ReadonlyMap<string, LeitnerCard>;
  today: number;
  onReview: (card: LeitnerCard, isKnown: boolean) => void;
  onNextDay: () => void;
}) {
  const t = useTranslations("examBuilder.games.spaced");
  const tCard = useTranslations("examBuilder.flashcards");
  const [queue, setQueue] = useState<string[] | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [reviewedToday, setReviewedToday] = useState(0);

  const entries = cards.map((card) => schedule.get(card.key) ?? { key: card.key, box: 0, dueDay: 0 });
  const due = entries.filter((entry) => entry.dueDay <= today);
  const nextDue = Math.min(...entries.filter((entry) => entry.dueDay > today).map((entry) => entry.dueDay));
  const byKey = new Map(cards.map((card) => [card.key, card]));
  const current = queue?.[0] ? byKey.get(queue[0]) : undefined;

  const rate = (isKnown: boolean) => {
    if (!queue?.[0]) return;
    const entry = entries.find((item) => item.key === queue[0]);
    if (!entry) return;
    onReview(entry, isKnown);
    setReviewedToday((value) => value + 1);
    setIsFlipped(false);
    // A forgotten card comes back at the end of today's queue, as in a paper Leitner box.
    setQueue([...queue.slice(1), ...(isKnown ? [] : [queue[0]])]);
  };

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-sm text-fg">
          <Icon icon={CalendarClock} size="sm" className="text-fg-muted" />
          {t("today", { day: today + 1 })}
          <span className="font-semibold">{t("due", { count: due.length })}</span>
        </span>
        <Button
          size="sm"
          variant="secondary"
          label={t("nextDay")}
          onClick={() => {
            setQueue(null);
            setIsFlipped(false);
            setReviewedToday(0);
            onNextDay();
          }}
        />
      </div>

      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {LEITNER_INTERVALS.map((days, box) => {
          const inBox = entries.filter((entry) => entry.box === box);
          const dueInBox = inBox.filter((entry) => entry.dueDay <= today).length;
          return (
            <li
              key={box}
              className={cn(
                "flex flex-col gap-1 rounded-control border bg-surface px-3 py-3",
                dueInBox ? "border-warning" : "border-border",
              )}
            >
              <span className="text-xs font-semibold text-fg-muted">{t("box", { box: box + 1 })}</span>
              <span className="text-2xl font-semibold text-fg tabular-nums">{inBox.length}</span>
              <span className="text-xs text-fg-muted">{days ? t("every", { days }) : t("daily")}</span>
              {dueInBox ? (
                <span className="text-xs font-semibold text-warning">
                  {t("dueInBox", { count: dueInBox })}
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>

      {current ? (
        <div className="flex flex-col gap-4">
          <span className="text-sm text-fg-muted tabular-nums">
            {t("left", { count: queue?.length ?? 0 })}
          </span>
          <FlipCard card={current} isFlipped={isFlipped} onFlip={() => setIsFlipped((value) => !value)} />
          <span className="flex justify-center gap-2">
            {isFlipped ? (
              <>
                <Button
                  variant="secondary"
                  label={tCard("again")}
                  icon={<Icon icon={RotateCcw} size="sm" />}
                  onClick={() => rate(false)}
                />
                <Button
                  variant="primary"
                  label={tCard("known")}
                  icon={<Icon icon={Check} size="sm" />}
                  onClick={() => rate(true)}
                />
              </>
            ) : (
              <Button variant="primary" label={tCard("flip")} onClick={() => setIsFlipped(true)} />
            )}
          </span>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4 rounded-card border border-border bg-surface px-6 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-success-subtle text-success">
            <Icon icon={due.length ? CalendarClock : CircleCheck} size="lg" />
          </span>
          <span className="flex max-w-md flex-col gap-1">
            <span className="text-lg font-semibold text-fg">
              {due.length ? t("readyTitle", { count: due.length }) : t("doneTitle")}
            </span>
            <span className="text-sm text-fg-muted">
              {due.length
                ? t("readyDescription")
                : Number.isFinite(nextDue)
                  ? t("doneDescription", { reviewed: reviewedToday, days: nextDue - today })
                  : t("emptyDescription")}
            </span>
          </span>
          {due.length ? (
            <Button
              variant="primary"
              label={t("start", { count: due.length })}
              onClick={() => setQueue(due.map((entry) => entry.key))}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
