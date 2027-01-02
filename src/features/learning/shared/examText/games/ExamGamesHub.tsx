"use client";

import type { RaceReply } from "@/entities/learning/examText/examText.games";
import type { RaceCheck, RaceResult } from "@/features/learning/shared/games/TimeAttackGame";
import { useState, type CSSProperties, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import type { ExamFlashcard } from "@/entities/learning/examText/examText.flashcards";
import { SELF_STUDY_ERROR_MESSAGES } from "@/entities/learning/selfStudy/selfStudy.constants";
import {
  BADGES,
  BADGE_IDS,
  DAILY_QUESTS,
  QUEST_IDS,
  QUIZ_KINDS,
  questProgress,
  type BadgeId,
  type GameStats,
  type LeitnerCard,
  type QuestId,
  type QuizItem,
} from "@/entities/learning/examText/examText.games";
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  Clock,
  Award,
  CalendarClock,
  Check,
  Crown,
  Flame,
  Gamepad2,
  GraduationCap,
  Lock,
  Rocket,
  Target,
  Timer,
  User,
  Users,
  Smartphone,
  Zap,
} from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { EXAM_GAMES, type ExamGame } from "../examBuilder.constants";
import { ClassArenaGame } from "./ClassArenaGame";
import { BACKDROPS, GameBackdrop } from "@/features/learning/shared/games/GameBackdrop";
import { GameProgressStrip, PlayerBanner } from "./GameProgressBar";
import { SpacedReviewGame } from "./SpacedReviewGame";
import { LoadingRegion } from "@/shared/loading/LoadingRegion";
import { BlockSkeleton } from "@/ui/loading/SkeletonBlocks";

// The race and its motion library load when the teacher opens it, not with the exam builder.
const TimeAttackGame = dynamic(
  () => import("@/features/learning/shared/games/TimeAttackGame").then((mod) => mod.TimeAttackGame),
  {
    ssr: false,
    loading: () => (
      <LoadingRegion>
        <BlockSkeleton className="h-64" />
      </LoadingRegion>
    ),
  },
);

/** Each game owns one colour, used for its art, border, facts and button. */
const GAME_LOOK = {
  [EXAM_GAMES.TIME_ATTACK]: {
    icon: Timer,
    tile: "bg-tint-amber",
    badge: "bg-warning text-on-brand",
    edge: "border-warning",
    ink: "text-warning",
    facts: [Clock, User, Zap],
  },
  [EXAM_GAMES.SPACED]: {
    icon: CalendarClock,
    tile: "bg-tint-mint",
    badge: "bg-success text-on-brand",
    edge: "border-success",
    ink: "text-success",
    facts: [Clock, User, Brain],
  },
  [EXAM_GAMES.ARENA]: {
    icon: Users,
    tile: "bg-info-subtle",
    badge: "bg-info text-on-brand",
    edge: "border-info",
    ink: "text-info",
    facts: [Clock, Users, Smartphone],
  },
} as const;
/** Message keys of the three facts under each game. */
const FACT_KEYS = ["f1", "f2", "f3"] as const;

const QUEST_LOOK: Record<QuestId, { icon: typeof Timer; game: ExamGame }> = {
  [QUEST_IDS.REVIEW]: { icon: CalendarClock, game: EXAM_GAMES.SPACED },
  [QUEST_IDS.RACE]: { icon: Timer, game: EXAM_GAMES.TIME_ATTACK },
  [QUEST_IDS.ARENA]: { icon: Users, game: EXAM_GAMES.ARENA },
};

const ALL_GAMES: readonly ExamGame[] = Object.values(EXAM_GAMES);

const BADGE_ICONS: Record<BadgeId, typeof Timer> = {
  [BADGE_IDS.FIRST_GAME]: Rocket,
  [BADGE_IDS.STREAK]: Flame,
  [BADGE_IDS.RACER]: Target,
  [BADGE_IDS.SCHOLAR]: GraduationCap,
  [BADGE_IDS.HOST]: Crown,
  [BADGE_IDS.LEVEL]: Award,
};

export function ExamGamesHub({
  items,
  cards,
  stats,
  playerName,
  schedule,
  today,
  onTimeAttackDone,
  checkRace,
  raceResult,
  onReview,
  onNextDay,
  onArenaDone,
  games = ALL_GAMES,
  hasRewards = true,
  lead,
  aside,
}: {
  items: QuizItem[];
  cards: ExamFlashcard[];
  stats: GameStats;
  playerName: string;
  schedule: ReadonlyMap<string, LeitnerCard>;
  today: number;
  onTimeAttackDone: (replies: RaceReply[], localScore: number) => void;
  /** The server marks every race answer; unset until there is something saved for it to mark. */
  checkRace?: RaceCheck | undefined;
  raceResult?: RaceResult | undefined;
  onReview: (card: LeitnerCard, isKnown: boolean) => void;
  onNextDay: () => void;
  onArenaDone: () => void;
  /** The games on offer; a student practising alone has no class to host a live round for. */
  games?: readonly ExamGame[];
  /**
   * Experience, levels, daily quests and badges. A student practising their own material sets
   * their own goals, so their hub shows the games and their best score only.
   */
  hasRewards?: boolean;
  /** What heads the games instead of the level banner. */
  lead?: ReactNode;
  /** What stands beside the games instead of quests and badges. */
  aside?: ReactNode;
}) {
  const t = useTranslations("examBuilder.games");
  const [game, setGame] = useState<ExamGame | null>(null);
  const due = cards.filter((card) => (schedule.get(card.key)?.dueDay ?? 0) <= today).length;
  const arenaItems = items.filter((item) => item.kind !== QUIZ_KINDS.TEXT);
  const meta: Record<ExamGame, string> = {
    [EXAM_GAMES.TIME_ATTACK]: checkRace
      ? t("hub.timeAttackMeta", { best: stats.best, count: items.length })
      : t("hub.saveFirst"),
    [EXAM_GAMES.SPACED]: t("hub.spacedMeta", { due, count: cards.length }),
    [EXAM_GAMES.ARENA]: t("hub.arenaMeta", { count: arenaItems.length }),
  };

  if (!items.length && !cards.length)
    return (
      <section
        aria-label={t("label")}
        className="flex flex-1 items-center justify-center bg-surface-sunken p-6"
      >
        <EmptyState
          icon={<Icon icon={Gamepad2} size="lg" />}
          title={t("emptyTitle")}
          description={t("emptyDescription")}
        />
      </section>
    );

  if (game)
    return (
      <section
        aria-label={t("label")}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-surface-sunken"
      >
        <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                label={t("allGames")}
                icon={<Icon icon={ArrowLeft} size="sm" />}
                onClick={() => setGame(null)}
              />
              <span
                className={cn(
                  "flex size-7 items-center justify-center rounded-control",
                  GAME_LOOK[game].badge,
                )}
              >
                <Icon icon={GAME_LOOK[game].icon} size="sm" />
              </span>
              <span className="text-base font-semibold text-fg">{t(`hub.${game}`)}</span>
            </span>
            {hasRewards ? <GameProgressStrip stats={stats} /> : null}
          </div>
          {game === EXAM_GAMES.TIME_ATTACK ? (
            checkRace ? (
              <TimeAttackGame
                items={items}
                best={stats.best}
                awardsXp={hasRewards}
                check={checkRace}
                result={raceResult}
                errorMessages={SELF_STUDY_ERROR_MESSAGES}
                onFinish={onTimeAttackDone}
              />
            ) : null
          ) : game === EXAM_GAMES.SPACED ? (
            <SpacedReviewGame
              cards={cards}
              schedule={schedule}
              today={today}
              onReview={onReview}
              onNextDay={onNextDay}
            />
          ) : (
            <ClassArenaGame
              items={arenaItems}
              onFinish={() => {
                onArenaDone();
                setGame(null);
              }}
            />
          )}
        </div>
      </section>
    );

  return (
    <section
      aria-label={t("label")}
      className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-surface-sunken"
    >
      <div
        className={cn(
          "grid flex-1 content-start gap-4 p-4 lg:p-6",
          (hasRewards || aside) && "xl:grid-cols-[minmax(0,1fr)_22rem]",
        )}
      >
        <div className="flex min-w-0 flex-col gap-4">
          {hasRewards ? <PlayerBanner stats={stats} name={playerName} /> : lead}
          <span className="text-lg font-semibold text-fg">{t("hub.choose")}</span>
          <ul className={cn("grid gap-4", games.length > 2 ? "md:grid-cols-3" : "md:grid-cols-2")}>
            {games.map((value) => {
              const look = GAME_LOOK[value];
              return (
                <li key={value} className="flex">
                  <button
                    type="button"
                    disabled={value === EXAM_GAMES.TIME_ATTACK && !checkRace}
                    onClick={() => setGame(value)}
                    className={cn(
                      "group flex w-full flex-col overflow-hidden rounded-card border-2 bg-surface text-left transition-transform duration-normal ease-emphasized hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60",
                      look.edge,
                    )}
                  >
                    <span
                      className={cn(
                        "relative flex h-40 items-center justify-center overflow-hidden",
                        look.tile,
                      )}
                    >
                      <GameBackdrop palette={BACKDROPS.ON_SURFACE} density={6} />
                      <span
                        className={cn(
                          "relative flex size-24 -rotate-6 items-center justify-center rounded-card transition-transform duration-normal ease-emphasized group-hover:scale-110 group-hover:rotate-3",
                          look.badge,
                        )}
                      >
                        <Icon icon={look.icon} size="lg" className="size-12" />
                      </span>
                      <span
                        className={cn(
                          "absolute top-3 left-3 rounded-control bg-surface px-2.5 py-1 text-xs font-semibold",
                          look.ink,
                        )}
                      >
                        {meta[value]}
                      </span>
                    </span>
                    <span className="flex flex-1 flex-col gap-3 p-5">
                      <span className="text-xl font-semibold text-fg">{t(`hub.${value}`)}</span>
                      <span className="text-sm text-fg-muted">{t(`hub.${value}Description`)}</span>
                      <span className="flex flex-1 flex-wrap content-start gap-1.5">
                        {look.facts.map((fact, slot) => (
                          <span
                            key={FACT_KEYS[slot]}
                            className="flex items-center gap-1.5 rounded-control bg-surface-sunken px-2 py-1 text-xs font-medium text-fg"
                          >
                            <Icon icon={fact} size="xsm" className={look.ink} />
                            {t(`hub.facts.${value}.${FACT_KEYS[slot] ?? FACT_KEYS[0]}`)}
                          </span>
                        ))}
                      </span>
                      <span
                        className={cn(
                          "mt-1 flex items-center justify-between rounded-control px-4 py-2.5 text-sm font-semibold",
                          look.badge,
                        )}
                      >
                        {t("hub.play")}
                        <Icon
                          icon={ArrowRight}
                          size="sm"
                          className="transition-transform duration-fast group-hover:translate-x-1"
                        />
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {hasRewards ? (
          <aside className="flex flex-col gap-4">
            <div className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
              <span className="flex items-center justify-between">
                <span className="text-base font-semibold text-fg">{t("quests.title")}</span>
                <span className="text-xs text-fg-muted">{t("quests.resets")}</span>
              </span>
              <ul className="flex flex-col gap-2">
                {DAILY_QUESTS.map((quest) => {
                  const value = Math.min(quest.goal, questProgress(quest.id, stats));
                  const isDone = value >= quest.goal;
                  const look = QUEST_LOOK[quest.id];
                  return (
                    <li key={quest.id}>
                      <button
                        type="button"
                        onClick={() => setGame(look.game)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-control border p-3 text-left transition-colors duration-fast",
                          isDone ? "border-success bg-tint-mint" : "border-border hover:bg-surface-hover",
                        )}
                      >
                        <span
                          className={cn(
                            "flex size-9 shrink-0 items-center justify-center rounded-control",
                            isDone ? "bg-success text-on-brand" : "bg-surface-sunken text-fg-muted",
                          )}
                        >
                          <Icon icon={isDone ? Check : look.icon} size="sm" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                          <span className="text-sm font-medium text-fg">
                            {t(`quests.${quest.id}`, { goal: quest.goal })}
                          </span>
                          <QuestBar value={value} goal={quest.goal} isDone={isDone} />
                        </span>
                        <span
                          className={cn(
                            "shrink-0 text-xs font-semibold tabular-nums",
                            isDone ? "text-success" : "text-warning",
                          )}
                        >
                          {t("quests.reward", { xp: quest.xp })}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
              <span className="flex items-center justify-between">
                <span className="text-base font-semibold text-fg">{t("badges.title")}</span>
                <span className="text-xs text-fg-muted tabular-nums">
                  {t("badges.count", {
                    earned: BADGES.filter((badge) => badge.value(stats) >= badge.goal).length,
                    total: BADGES.length,
                  })}
                </span>
              </span>
              <ul className="grid grid-cols-3 gap-2">
                {BADGES.map((badge) => {
                  const value = Math.min(badge.goal, badge.value(stats));
                  const isEarned = value >= badge.goal;
                  return (
                    <li
                      key={badge.id}
                      title={t(`badges.${badge.id}Hint`, { goal: badge.goal })}
                      className={cn(
                        "flex flex-col items-center gap-1.5 rounded-control border-2 px-2 py-3 text-center",
                        isEarned
                          ? "border-warning bg-tint-amber"
                          : "border-dashed border-border bg-surface-sunken",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-11 items-center justify-center rounded-full",
                          isEarned
                            ? "animate-scale-in bg-warning text-on-brand"
                            : "bg-surface text-fg-subtle",
                        )}
                      >
                        <Icon icon={isEarned ? BADGE_ICONS[badge.id] : Lock} size="md" />
                      </span>
                      <span className={cn("text-xs font-semibold", isEarned ? "text-fg" : "text-fg-muted")}>
                        {t(`badges.${badge.id}`)}
                      </span>
                      <span className="text-xs text-fg-muted tabular-nums">
                        {isEarned ? t("badges.earned") : t("badges.progress", { value, goal: badge.goal })}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        ) : (
          aside
        )}
      </div>
    </section>
  );
}

function QuestBar({ value, goal, isDone }: { value: number; goal: number; isDone: boolean }) {
  const t = useTranslations("examBuilder.games.quests");
  const share = { "--quest-share": `${(value / goal) * 100}%` } as CSSProperties;
  return (
    <span className="flex items-center gap-2">
      <span className="h-2 flex-1 overflow-hidden rounded-control bg-surface-sunken" style={share}>
        <span
          className={cn(
            "block h-full w-(--quest-share) transition-[width] duration-slow ease-standard",
            isDone ? "bg-success" : "bg-warning",
          )}
        />
      </span>
      <span className="text-xs text-fg-muted tabular-nums">{t("progress", { value, goal })}</span>
    </span>
  );
}
