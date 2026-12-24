"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { LucideIcon } from "lucide-react";
import { Icon } from "@astryxdesign/core/Icon";
import { FORGETFUL_LAPSES, STATE_BUCKETS } from "@/entities/learning/review/review.constants";
import { dayQueue, learnerCards } from "@/entities/learning/review/review.selectors";
import { bucketCounts } from "@/entities/learning/review/review.stats";
import { Link } from "@/i18n/navigation";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { CalendarClock, CircleAlert, CircleCheck, Library } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import type { ReviewLearner } from "../shared/useReviewLearner";
import { useSessionLink } from "../shared/useSessionLink";

const PERCENT = 100;
const TILE_CLASS =
  "flex min-w-0 items-center gap-3 rounded-card border border-border bg-surface p-4 text-left";
const PRESSABLE_CLASS = "cursor-pointer transition-colors duration-fast hover:border-border-strong";
const TONES = { INFO: "bg-info-subtle", SUCCESS: "bg-success-subtle", WARNING: "bg-warning-subtle" } as const;

/** Where the learner stands over every card. A tile that names a set of cards opens it. */
export function WordTotals({
  learner,
  isForgetful,
  onForgetful,
}: {
  learner: ReviewLearner;
  /** The list below already shows only the cards often forgotten. */
  isForgetful: boolean;
  onForgetful: () => void;
}) {
  const { store, learnerId, now, zone } = learner;
  const cards = learnerCards(store, learnerId);
  return (
    <WordTotalsView
      total={cards.length}
      due={dayQueue(store, learnerId, now, { zone }).length}
      known={bucketCounts(cards)[STATE_BUCKETS.MATURE]}
      forgetful={cards.filter((card) => card.lapses >= FORGETFUL_LAPSES).length}
      isForgetful={isForgetful}
      onForgetful={onForgetful}
    />
  );
}

/** The four tiles from their numbers, whoever counted them. */
export function WordTotalsView({
  total,
  due,
  known,
  forgetful,
  isForgetful,
  onForgetful,
}: {
  total: number;
  due: number;
  known: number;
  forgetful: number;
  isForgetful: boolean;
  onForgetful: () => void;
}) {
  const t = useTranslations("learnerReview.wordList.totals"),
    sessionLink = useSessionLink();
  return (
    <section aria-label={t("label")} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Link href={LEARNING_ROUTES.reviewWordList} className={cn(TILE_CLASS, PRESSABLE_CLASS)}>
        <TileBody icon={Library} tone={TONES.INFO} value={total} label={t("all")} />
      </Link>
      {due ? (
        <Link {...sessionLink(LEARNING_ROUTES.reviewSession())} className={cn(TILE_CLASS, PRESSABLE_CLASS)}>
          <TileBody icon={CalendarClock} tone={TONES.INFO} value={due} label={t("due")} />
        </Link>
      ) : (
        <div className={TILE_CLASS}>
          <TileBody icon={CalendarClock} tone={TONES.INFO} value={due} label={t("due")} />
        </div>
      )}
      <div className={TILE_CLASS}>
        <TileBody
          icon={CircleCheck}
          tone={TONES.SUCCESS}
          value={known}
          label={t("known", { percent: Math.round((known / Math.max(total, 1)) * PERCENT) })}
        />
      </div>
      <button
        type="button"
        aria-pressed={isForgetful}
        onClick={onForgetful}
        className={cn(TILE_CLASS, PRESSABLE_CLASS, isForgetful && "border-brand")}
      >
        <TileBody icon={CircleAlert} tone={TONES.WARNING} value={forgetful} label={t("forgetful")} />
      </button>
    </section>
  );
}

function TileBody({
  icon,
  tone,
  value,
  label,
}: {
  icon: LucideIcon;
  tone: string;
  value: ReactNode;
  label: string;
}) {
  return (
    <>
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-control", tone)}>
        <Icon icon={icon} size="md" color="primary" />
      </span>
      <span className="min-w-0">
        <span className="block text-2xl leading-none font-semibold">{value}</span>
        <span className="mt-1 block text-xs text-fg-muted">{label}</span>
      </span>
    </>
  );
}
