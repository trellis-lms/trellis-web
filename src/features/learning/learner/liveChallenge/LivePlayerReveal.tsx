"use client";
import { useLocale, useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { LIVE_ANSWER_STATES as S } from "@/entities/liveChallenge/liveChallenge.constants";
import { rankedRow } from "@/entities/liveChallenge/liveChallenge.board";
import type { LivePlayerRoom } from "@/entities/liveChallenge/liveChallenge.types";
import { LiveBoard } from "@/features/learning/shared/liveChallenge/LiveBoard";
import { LiveNextBar } from "@/features/learning/shared/liveChallenge/LiveNextBar";
import { LIVE_SCALES, OUTCOME_LOOK, revealStage } from "@/features/learning/shared/liveChallenge/liveLook";
import { LiveOptions } from "@/features/learning/shared/liveChallenge/LiveOptions";
import { LiveVoided } from "@/features/learning/shared/liveChallenge/LiveVoided";
import { MathText } from "@/features/learning/shared/math/MathText";
import type { Locale } from "@/i18n/routing";
import { formatNumber } from "@/shared/lib/format";
import { cn } from "@/ui/lib/cn";

/** After the close: right or wrong with the answers, then the board, then the next question by itself. */
export function LivePlayerReveal({ room, now }: { room: LivePlayerRoom; now: number }) {
  const t = useTranslations("liveChallenge"),
    locale = useLocale() as Locale;
  const { me, question, reveal } = room,
    outcome = room.outcome ?? S.NONE,
    look = OUTCOME_LOOK[outcome],
    stage = revealStage(room, now);
  return (
    <div className="flex flex-1 flex-col gap-5">
      {room.isVoided ? (
        <LiveVoided />
      ) : (
        <section
          role="status"
          className={cn("flex animate-scale-in items-center gap-4 rounded-card p-5", look.tile)}
        >
          <Icon icon={look.icon} size="lg" className="shrink-0" />
          <span className="min-w-0 flex-1 text-xl font-semibold">{t(`play.${outcome}`)}</span>
          {me?.gained ? (
            <span className="shrink-0 text-2xl font-semibold tabular-nums">
              {t("board.gained", { points: formatNumber(me.gained, locale) })}
            </span>
          ) : null}
        </section>
      )}
      {me && me.rank !== null ? (
        <dl className="grid grid-cols-2 gap-3">
          <Figure
            label={t("play.place")}
            value={t("report.rightOf", { right: me.rank, total: room.playerCount })}
          />
          <Figure label={t("play.total")} value={formatNumber(me.points, locale)} />
        </dl>
      ) : null}
      {stage.isBoard && room.board ? (
        <section className="animate-fade-in space-y-3">
          <h1 className="font-semibold">{t("board.title")}</h1>
          <LiveBoard
            board={room.board}
            scale={LIVE_SCALES.PHONE}
            me={rankedRow(me)}
            isSettled={stage.isSettled}
          />
        </section>
      ) : question && reveal ? (
        <section className="space-y-3">
          <h1 className="font-semibold break-words">
            <MathText text={question.prompt} />
          </h1>
          <LiveOptions
            question={question}
            scale={LIVE_SCALES.PHONE}
            reveal={reveal}
            chosen={room.answer ?? []}
          />
        </section>
      ) : null}
      <div className="mt-auto py-2">
        <LiveNextBar room={room} now={now} />
      </div>
    </div>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-card border border-border bg-surface px-4 py-3">
      <dt className="text-xs text-fg-muted">{label}</dt>
      <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
