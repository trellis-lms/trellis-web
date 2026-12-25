"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import type { SelfStudyProgress } from "@/entities/learning/selfStudy/selfStudy.types";
import { GAME_TONES } from "@/features/learning/shared/games/gameLook";
import { TimerRing } from "@/features/learning/shared/games/TimerRing";
import { CircleAlert, Flame, Trophy } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

const PERCENT = 100;
const NO_VALUE = "—";

/**
 * The head of a student's own games, in the place a teacher sees levels: how much of the set they
 * know, the best race and how the last one went, the study streak and what is still missed.
 */
export function PracticeBanner({
  progress,
  streak,
  isSaved,
}: {
  progress: SelfStudyProgress;
  /** Null while it is not known. */
  streak: number | null;
  isSaved: boolean;
}) {
  const t = useTranslations("selfStudy.progress");
  const missed = progress.weak.length;
  const left = progress.total - progress.mastered;
  const percent = progress.total ? Math.round((progress.mastered / progress.total) * PERCENT) : 0;
  const change = progress.lastChange;
  return (
    <div className="flex flex-col gap-5 rounded-card border border-border bg-surface p-5 text-fg lg:p-6">
      <span className="flex items-center gap-4">
        <TimerRing value={progress.mastered} max={Math.max(progress.total, 1)} tone={GAME_TONES.INK_BRAND}>
          <span className="text-3xl leading-none font-semibold tabular-nums">
            {t("percent", { percent })}
          </span>
          <span className="text-xs font-semibold text-fg-muted">{t("ringCaption")}</span>
        </TimerRing>
        <span className="flex max-w-md flex-col gap-1">
          <span className="text-2xl font-semibold">
            {t("headline", { mastered: progress.mastered, total: progress.total })}
          </span>
          <span className="text-sm text-fg-muted">{isSaved ? t("nudge", { left }) : t("unsaved")}</span>
        </span>
      </span>
      <span className="grid grid-cols-3 gap-2 sm:gap-3">
        <Tile icon={Trophy} tone={GAME_TONES.SUCCESS} label={t("best")}>
          <span className="text-xl leading-tight font-semibold tabular-nums">
            {progress.best === null ? t("bestNone") : progress.best}
          </span>
          {change !== null ? (
            <span
              className={cn(
                "hidden text-xs font-medium sm:block",
                change > 0 ? "text-success" : change < 0 ? "text-danger" : "text-fg-muted",
              )}
            >
              {change > 0
                ? t("up", { delta: change })
                : change < 0
                  ? t("down", { delta: change })
                  : t("same")}
            </span>
          ) : null}
        </Tile>
        <Tile icon={Flame} tone={GAME_TONES.WARNING} label={t("streak")}>
          <span className="text-xl leading-tight font-semibold tabular-nums">
            {streak === null ? NO_VALUE : t("streakValue", { count: streak })}
          </span>
        </Tile>
        <Tile icon={CircleAlert} tone={GAME_TONES.INFO} label={t("missedLabel")}>
          <span className="text-xl leading-tight font-semibold tabular-nums">{missed}</span>
        </Tile>
      </span>
    </div>
  );
}

function Tile({
  icon,
  tone,
  label,
  children,
}: {
  icon: typeof Trophy;
  tone: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <span className="flex min-w-0 flex-col items-start gap-2 rounded-control bg-surface-sunken p-3 text-fg sm:flex-row sm:items-center sm:gap-3">
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-control", tone)}>
        <Icon icon={icon} size="md" />
      </span>
      <span className="flex min-w-0 flex-col">
        {children}
        <span className="text-xs text-fg-muted">{label}</span>
      </span>
    </span>
  );
}
