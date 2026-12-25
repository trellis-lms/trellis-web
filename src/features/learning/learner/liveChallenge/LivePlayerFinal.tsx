"use client";
import { useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { LIVE_ANSWER_STATES as S } from "@/entities/liveChallenge/liveChallenge.constants";
import { rankedRow } from "@/entities/liveChallenge/liveChallenge.board";
import type { LivePlayerRoom } from "@/entities/liveChallenge/liveChallenge.types";
import { CELEBRATIONS, celebrate } from "@/features/learning/shared/games/celebrate";
import { LiveBoard } from "@/features/learning/shared/liveChallenge/LiveBoard";
import { LIVE_SCALES, OUTCOME_LOOK } from "@/features/learning/shared/liveChallenge/liveLook";
import { MathText } from "@/features/learning/shared/math/MathText";
import type { Locale } from "@/i18n/routing";
import { formatNumber } from "@/shared/lib/format";
import { Trophy } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

/** Places that get confetti on the player's own screen. */
const PODIUM_PLACES = 3;

export function LivePlayerFinal({
  room,
  back,
}: {
  room: LivePlayerRoom;
  back: { label: string; href: string };
}) {
  const t = useTranslations("liveChallenge"),
    locale = useLocale() as Locale;
  const { me } = room,
    answers = room.answers ?? [],
    isOnPodium = me !== null && me.rank !== null && me.rank <= PODIUM_PLACES && me.points > 0;
  // Confetti is drawn by the browser on its own canvas, outside React.
  useEffect(() => {
    if (isOnPodium) void celebrate(CELEBRATIONS.RECORD);
  }, [isOnPodium]);
  return (
    <div className="flex flex-1 flex-col gap-6 py-4">
      {me ? (
        <section className="flex animate-scale-in flex-col items-center gap-2 rounded-card border border-border bg-surface px-5 py-6 text-center">
          <span
            className={cn(
              "flex size-14 items-center justify-center rounded-card",
              isOnPodium ? "bg-tint-amber text-warning" : "bg-surface-sunken text-fg-muted",
            )}
          >
            <Icon icon={Trophy} size="lg" />
          </span>
          <h1 className="text-2xl font-semibold">
            {me.rank === null ? t("play.finalNoRank") : t("play.finalTitle", { rank: me.rank })}
          </h1>
          {me.rank === null ? null : (
            <p className="text-sm text-fg-muted">{t("play.finalOf", { count: room.playerCount })}</p>
          )}
          <p className="text-sm">
            <span className="font-semibold tabular-nums">
              {t("board.points", { points: formatNumber(me.points, locale) })}
            </span>
            {answers.length ? (
              <>
                {" "}
                · {t("play.rightCount")}{" "}
                <span className="font-semibold tabular-nums">
                  {t("report.rightOf", {
                    right: answers.filter((item) => item.state === S.RIGHT).length,
                    total: answers.length,
                  })}
                </span>
              </>
            ) : null}
          </p>
        </section>
      ) : null}
      {room.board ? (
        <section className="space-y-3">
          <h2 className="font-semibold">{t("board.title")}</h2>
          <LiveBoard
            board={{ ...room.board, rows: room.board.rows.map((row) => ({ ...row, previousRank: null })) }}
            scale={LIVE_SCALES.PHONE}
            me={rankedRow(me)}
          />
        </section>
      ) : null}
      {me && answers.length ? (
        <section className="space-y-3">
          <h2 className="font-semibold">{t("play.yourAnswers")}</h2>
          <ol className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
            {answers.map((item) => {
              const look = OUTCOME_LOOK[item.state];
              return (
                <li key={item.position} className="flex min-w-0 items-start gap-3 px-4 py-3">
                  <span className="shrink-0 text-sm font-semibold text-fg-muted tabular-nums">
                    {item.position + 1}
                  </span>
                  <span className="min-w-0 flex-1 text-sm break-words">
                    <MathText text={item.prompt} />
                  </span>
                  <span className={cn("flex shrink-0 items-center gap-1 text-sm font-medium", look.ink)}>
                    <Icon icon={look.icon} size="sm" />
                    {t(`play.states.${item.state}`)}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}
      <Button
        variant="primary"
        size="lg"
        className="w-full sm:w-auto sm:min-w-56 sm:self-center"
        label={back.label}
        href={back.href}
      />
    </div>
  );
}
