"use client";
import { useLocale, useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Icon } from "@astryxdesign/core/Icon";
import type { LiveBoardRow, LiveSharedBoard } from "@/entities/liveChallenge/liveChallenge.types";
import type { Locale } from "@/i18n/routing";
import { formatNumber } from "@/shared/lib/format";
import { ArrowDown, ArrowUp } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { LIVE_SCALES, type LiveScale } from "./liveLook";
import { useCountUp } from "./useCountUp";

const LANE_REM = { LARGE: 6, SMALL: 3.75 } as const;
/** The player's own lane, when it is not among the first, stands a little apart. */
const OWN_LANE_GAP = 0.25;
const SHARE_MAX = 100;
/** The shortest bar still reaches past the picture, so a player without points has one too. */
const SHARE_MIN = 14;

const MEDALS = ["bg-warning text-on-brand", "bg-info text-on-brand", "bg-danger text-on-danger"] as const;
const FILLS = ["bg-tint-amber", "bg-info-subtle", "bg-tint-rose"] as const;
const LOOK = { MEDAL_NONE: "bg-surface-sunken text-fg-muted", FILL_NONE: "bg-surface-sunken" } as const;

type Props = {
  board: LiveSharedBoard;
  scale: LiveScale;
  /** The player looking at it: marked, and given a lane of their own when not among the first. */
  me?: LiveBoardRow | null;
  /** Before this the lanes stand as they were before the last question; then they race to their new places. */
  isSettled?: boolean;
};

/** Which lane each row starts from: its order before the last question, or below the board for a newcomer. */
function startLanes(rows: readonly LiveBoardRow[]): Map<string, number> {
  const lanes = new Map(rows.map((row, lane) => [row.id, lane]));
  if (rows.every((row) => row.previousRank === null)) return lanes;
  const wasListed = (row: LiveBoardRow) => row.previousRank !== null && row.previousRank <= rows.length;
  [...rows]
    .filter(wasListed)
    .sort((a, b) => (a.previousRank ?? 0) - (b.previousRank ?? 0))
    .forEach((row, lane) => lanes.set(row.id, lane));
  rows.filter((row) => !wasListed(row)).forEach((row) => lanes.set(row.id, rows.length));
  return lanes;
}

/** The leaderboard as a race: a lane a player, as long as their points, that changes places on its own. */
export function LiveBoard({ board, scale, me, isSettled = true }: Props) {
  const t = useTranslations("liveChallenge.board");
  const { rows, tiedBeyond } = board,
    isLarge = scale === LIVE_SCALES.SCREEN,
    laneRem = isLarge ? LANE_REM.LARGE : LANE_REM.SMALL,
    best = Math.max(1, rows[0]?.points ?? 1),
    from = startLanes(rows),
    own = me && !rows.some((row) => row.id === me.id) ? me : null;
  const lanes = rows.map((row, lane) => ({ row, lane: isSettled ? lane : (from.get(row.id) ?? lane) }));
  if (own) lanes.push({ row: own, lane: rows.length + OWN_LANE_GAP });
  return (
    <div className="min-w-0">
      <ol
        className="relative overflow-hidden"
        style={{ height: `${(rows.length + (own ? 1 + OWN_LANE_GAP : 0)) * laneRem}rem` }}
      >
        {lanes.map(({ row, lane }) => (
          <Lane
            key={row.id}
            row={row}
            top={`${lane * laneRem}rem`}
            height={`${laneRem}rem`}
            best={best}
            isLarge={isLarge}
            isMe={row.id === me?.id}
            isSettled={isSettled}
          />
        ))}
      </ol>
      {tiedBeyond ? (
        <p className={cn("mt-2 text-fg-muted", isLarge ? "text-xl" : "text-sm")}>
          {t("tied", { count: tiedBeyond })}
        </p>
      ) : null}
    </div>
  );
}

function Lane({
  row,
  top,
  height,
  best,
  isLarge,
  isMe,
  isSettled,
}: {
  row: LiveBoardRow;
  top: string;
  height: string;
  best: number;
  isLarge: boolean;
  isMe: boolean;
  isSettled: boolean;
}) {
  const t = useTranslations("liveChallenge.board"),
    locale = useLocale() as Locale;
  const points = useCountUp(isSettled ? row.points : row.points - row.gained),
    rank = isSettled ? row.rank : (row.previousRank ?? row.rank),
    climbed = row.previousRank === null ? 0 : row.previousRank - row.rank,
    share = Math.max(SHARE_MIN, (points / best) * SHARE_MAX);
  return (
    <li
      className="duration-entrance absolute inset-x-0 top-0 py-1 transition-transform ease-emphasized motion-reduce:transition-none"
      style={{ transform: `translateY(${top})`, height }}
    >
      <div
        className={cn(
          "relative flex h-full min-w-0 items-center overflow-hidden rounded-card border-2 bg-surface",
          isLarge ? "gap-5 px-5 text-3xl" : "gap-3 px-3 text-base",
          isMe ? "border-brand" : "border-surface",
        )}
      >
        <span
          aria-hidden="true"
          className={cn("absolute inset-y-0 left-0 rounded-control", FILLS[rank - 1] ?? LOOK.FILL_NONE)}
          style={{ width: `${share}%` }}
        />
        <span
          className={cn(
            "relative flex shrink-0 items-center justify-center rounded-full font-semibold tabular-nums",
            isLarge ? "size-14" : "size-8 text-sm",
            MEDALS[rank - 1] ?? LOOK.MEDAL_NONE,
          )}
        >
          {rank}
        </span>
        {isLarge ? (
          <span aria-hidden="true" className="relative shrink-0">
            <Avatar name={row.name} size="lg" />
          </span>
        ) : null}
        <span className="relative min-w-0 flex-1 truncate font-semibold">
          {row.name}
          {isMe ? <span className="ml-2 text-sm font-semibold text-fg-brand">{t("you")}</span> : null}
        </span>
        {!isSettled && row.gained ? (
          <span className="relative shrink-0 animate-scale-in font-semibold text-success tabular-nums">
            {t("gained", { points: formatNumber(row.gained, locale) })}
          </span>
        ) : isSettled && climbed !== 0 ? (
          <span
            className={cn(
              "relative flex shrink-0 animate-scale-in items-center gap-1 font-semibold tabular-nums",
              isLarge ? "text-2xl" : "text-sm",
              climbed > 0 ? "text-success" : "text-danger",
            )}
          >
            <Icon icon={climbed > 0 ? ArrowUp : ArrowDown} size={isLarge ? "md" : "sm"} />
            <span aria-hidden="true">{Math.abs(climbed)}</span>
            <span className="sr-only">
              {t(climbed > 0 ? "climbed" : "dropped", { count: Math.abs(climbed) })}
            </span>
          </span>
        ) : null}
        <span className="relative shrink-0 text-right font-semibold tabular-nums">
          {formatNumber(points, locale)}
        </span>
      </div>
    </li>
  );
}
