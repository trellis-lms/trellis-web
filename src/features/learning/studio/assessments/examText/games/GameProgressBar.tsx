"use client";

import type { CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { levelOf, type GameStats } from "@/entities/learning/examText/examText.games";
import { Flame, Star, Trophy } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { GAME_TONES, RANK_KEYS } from "@/features/learning/shared/games/gameLook";
import { BACKDROPS, GameBackdrop } from "@/features/learning/shared/games/GameBackdrop";
import { TimerRing } from "@/features/learning/shared/games/TimerRing";

/** A week of streak dots: enough to show a rhythm without a calendar. */
const WEEK = 7;

/** The hub's banner: level ring, rank, experience and the daily streak, on the brand colour. */
export function PlayerBanner({ stats, name }: { stats: GameStats; name: string }) {
  const t = useTranslations("examBuilder.games.progress");
  const level = levelOf(stats.xp);
  const lit = stats.streakDays % WEEK || (stats.streakDays ? WEEK : 0);
  return (
    <div className="relative flex flex-col gap-5 overflow-hidden rounded-card bg-brand p-5 text-on-brand lg:flex-row lg:items-center lg:p-6">
      <GameBackdrop palette={BACKDROPS.ON_BRAND} />
      <span className="relative flex items-center gap-4">
        <TimerRing
          value={level.into}
          max={level.needed}
          tone={GAME_TONES.ON_BRAND}
          track={GAME_TONES.BRAND_TRACK}
        >
          <span className="text-xs font-semibold">{t("levelShort")}</span>
          <span className="text-4xl leading-none font-semibold tabular-nums">{level.level}</span>
        </TimerRing>
        <span className="flex flex-col gap-1">
          <span className="text-sm">{t("hello", { name })}</span>
          <span className="text-2xl font-semibold">
            {t(`ranks.${RANK_KEYS[Math.min(level.level, RANK_KEYS.length) - 1] ?? RANK_KEYS[0]}`)}
          </span>
          <span className="text-sm tabular-nums">
            {t("toNext", { left: level.needed - level.into, next: level.level + 1 })}
          </span>
        </span>
      </span>
      <span className="relative grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3 lg:ml-auto lg:max-w-3xl">
        <span className="flex flex-col justify-center gap-2 rounded-control bg-surface p-3 text-fg">
          <span className="flex items-center gap-3">
            <span
              className={cn(
                "flex size-10 items-center justify-center rounded-control",
                stats.isActiveToday ? "bg-warning text-on-brand" : "bg-tint-amber text-warning",
              )}
            >
              <Icon icon={Flame} size="md" />
            </span>
            <span className="flex flex-col">
              <span className="text-xl leading-tight font-semibold tabular-nums">{stats.streakDays}</span>
              <span className="text-xs text-fg-muted">{t("streakDays")}</span>
            </span>
          </span>
          <span className="flex gap-1" title={t("streakHint")}>
            {Array.from({ length: WEEK }, (_, day) => (
              <span
                key={day}
                className={cn("h-1.5 flex-1 rounded-control", day < lit ? "bg-warning" : "bg-surface-sunken")}
              />
            ))}
          </span>
        </span>
        <StatTile icon={Star} tone={GAME_TONES.INFO} value={stats.xp} label={t("xpTotal")} />
        <StatTile icon={Trophy} tone={GAME_TONES.SUCCESS} value={stats.best} label={t("record")} />
      </span>
    </div>
  );
}

function StatTile({
  icon,
  tone,
  value,
  label,
}: {
  icon: typeof Star;
  tone: string;
  value: number;
  label: string;
}) {
  return (
    <span className="flex items-center gap-3 rounded-control bg-surface p-3 text-fg">
      <span className={cn("flex size-10 items-center justify-center rounded-control", tone)}>
        <Icon icon={icon} size="md" />
      </span>
      <span className="flex flex-col">
        <span className="text-xl leading-tight font-semibold tabular-nums">{value}</span>
        <span className="text-xs text-fg-muted">{label}</span>
      </span>
    </span>
  );
}

/** The slim strip next to a running game's title: level, the bar to the next one, streak and XP. */
export function GameProgressStrip({ stats }: { stats: GameStats }) {
  const t = useTranslations("examBuilder.games.progress");
  const level = levelOf(stats.xp);
  const share = { "--level-share": `${(level.into / level.needed) * 100}%` } as CSSProperties;
  return (
    <span className="flex items-center gap-3 text-sm text-fg">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-on-brand tabular-nums">
        {level.level}
      </span>
      <span className="hidden h-2 w-40 overflow-hidden rounded-control bg-border sm:block" style={share}>
        <span className="block h-full w-(--level-share) bg-brand transition-[width] duration-slow ease-standard" />
      </span>
      <span className="flex items-center gap-1 tabular-nums">
        <Icon icon={Flame} size="sm" className={stats.isActiveToday ? "text-warning" : "text-fg-subtle"} />
        {stats.streakDays}
      </span>
      <span className="flex items-center gap-1 tabular-nums">
        <Icon icon={Star} size="sm" className="text-info" />
        {t("xp", { xp: stats.xp })}
      </span>
    </span>
  );
}
