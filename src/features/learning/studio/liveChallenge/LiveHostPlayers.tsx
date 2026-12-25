"use client";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { LIVE_LIMITS, LIVE_PHASES as P } from "@/entities/liveChallenge/liveChallenge.constants";
import type { LiveHostRoom, LivePlayerSummary } from "@/entities/liveChallenge/liveChallenge.types";
import { LiveBoard } from "@/features/learning/shared/liveChallenge/LiveBoard";
import { LIVE_SCALES, revealStage } from "@/features/learning/shared/liveChallenge/liveLook";
import { Check, WifiOff, X } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

const LEADERS = 3;
const SHARE_MAX = 100;

type Player = { id: string; name: string };
type Props = { room: LiveHostRoom; now: number; onRemove: (player: Player) => void };

/** The class next to the question: seats that light up as answers come in, then everybody's place. */
export function LiveHostPlayers({ room, now, onRemove }: Props) {
  const t = useTranslations("liveChallenge.host"),
    tBoard = useTranslations("liveChallenge.board");
  const { phase, players } = room;
  const isAsking = phase === P.OPEN || phase === P.CLOSING;
  if (phase === P.REVEAL)
    return (
      <aside className="flex min-h-0 min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-4">
        <h2 className="text-lg font-semibold">{tBoard("title")}</h2>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <LiveBoard
            board={{ rows: room.board, tiedBeyond: 0 }}
            scale={LIVE_SCALES.DESK}
            isSettled={revealStage(room, now).isDeskSettled}
          />
        </div>
      </aside>
    );
  return (
    <aside className="flex min-h-0 min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-4">
      <div className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">{t(isAsking ? "answered" : "players")}</h2>
          <span className="text-2xl font-semibold tabular-nums">
            {t("playersOf", {
              count: isAsking ? room.answeredCount : room.playerCount,
              max: isAsking ? room.playerCount : LIVE_LIMITS.MAX_PLAYERS,
            })}
          </span>
        </div>
        {isAsking ? (
          <span aria-hidden="true" className="block h-2 overflow-hidden rounded-control bg-surface-sunken">
            <span
              className="block h-full rounded-control bg-success transition-[width] duration-normal ease-standard"
              style={{ width: `${(room.answeredCount / Math.max(1, room.playerCount)) * SHARE_MAX}%` }}
            />
          </span>
        ) : null}
      </div>
      {players.length ? (
        <ul className="grid max-h-96 min-h-0 flex-1 grid-cols-2 content-start gap-2 overflow-y-auto sm:grid-cols-3 lg:max-h-none lg:grid-cols-2">
          {players.map((player) => (
            <Seat
              key={player.id}
              player={player}
              isLit={isAsking && player.hasAnswered}
              onRemove={() => onRemove(player)}
            />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-fg-muted">{t("noPlayers")}</p>
      )}
      {room.position > 0 ? (
        <section className="hidden shrink-0 space-y-2 border-t border-border pt-4 tall:lg:block">
          <h3 className="text-sm font-medium text-fg-muted">{t("leading")}</h3>
          <LiveBoard board={{ rows: room.board.slice(0, LEADERS), tiedBeyond: 0 }} scale={LIVE_SCALES.DESK} />
        </section>
      ) : null}
    </aside>
  );
}

function Seat({
  player,
  isLit,
  onRemove,
}: {
  player: LivePlayerSummary;
  isLit: boolean;
  onRemove: () => void;
}) {
  const t = useTranslations("liveChallenge.host");
  return (
    <li
      className={cn(
        "group relative flex min-h-12 min-w-0 items-center gap-2 rounded-control border-2 pr-1 pl-3 text-sm font-medium transition-colors duration-fast ease-standard",
        isLit ? "border-success bg-tint-mint" : "border-surface-sunken bg-surface-sunken",
        !player.isConnected && "text-fg-muted",
      )}
    >
      <span className="min-w-0 flex-1 truncate py-2">{player.name}</span>
      {player.isConnected ? null : (
        <span className="mr-2 flex shrink-0">
          <Icon icon={WifiOff} size="sm" />
          <span className="sr-only">{t("offline")}</span>
        </span>
      )}
      {isLit ? (
        <span className="mr-2 flex shrink-0 animate-scale-in text-success">
          <Icon icon={Check} size="sm" />
          <span className="sr-only">{t("hasAnswered")}</span>
        </span>
      ) : null}
      {/* With a mouse the button waits for the pointer or the keyboard; a finger always sees it. */}
      <span className="shrink-0 rounded-control bg-surface pointer-fine:absolute pointer-fine:right-1 pointer-fine:opacity-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100">
        <IconButton
          variant="ghost"
          size="sm"
          label={t("remove", { name: player.name })}
          icon={<Icon icon={X} size="sm" />}
          onClick={onRemove}
        />
      </span>
    </li>
  );
}
