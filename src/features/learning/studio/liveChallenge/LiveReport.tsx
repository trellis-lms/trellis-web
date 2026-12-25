"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Icon } from "@astryxdesign/core/Icon";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import type { LiveHostRoom, LiveQuestionReport } from "@/entities/liveChallenge/liveChallenge.types";
import { LivePodium } from "@/features/learning/shared/liveChallenge/LivePodium";
import { OUTCOME_LOOK } from "@/features/learning/shared/liveChallenge/liveLook";
import { MathText } from "@/features/learning/shared/math/MathText";
import type { Locale } from "@/i18n/routing";
import { formatNumber } from "@/shared/lib/format";
import { cn } from "@/ui/lib/cn";

const VIEWS = { PLAYERS: "byPlayer", QUESTIONS: "byQuestion" } as const;
type View = (typeof VIEWS)[keyof typeof VIEWS];
const SHARE_MAX = 100;
const PERCENT_FORMAT = { style: "percent", maximumFractionDigits: 0 } as const;

const rightShare = ({ right, wrong, unanswered }: LiveQuestionReport) =>
  right / Math.max(1, right + wrong + unanswered);

/** After the game: who won, then what each student and each question tells the teacher. */
export function LiveReport({
  room,
  report,
}: {
  room: LiveHostRoom;
  report: NonNullable<LiveHostRoom["report"]>;
}) {
  const t = useTranslations("liveChallenge.report"),
    tStates = useTranslations("liveChallenge.play.states"),
    locale = useLocale() as Locale;
  const [view, setView] = useState<View>(VIEWS.PLAYERS);
  const lowest = Math.min(...report.questions.map(rightShare));
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 p-4 py-8 lg:p-8">
      <LivePodium rows={room.board} />
      <section className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">{t("title")}</h2>
            <p className="text-sm text-fg-muted">{t("notCounted")}</p>
          </div>
          <SegmentedControl label={t("view")} value={view} onChange={(value) => setView(value as View)}>
            <SegmentedControlItem value={VIEWS.PLAYERS} label={t("byPlayer")} />
            <SegmentedControlItem value={VIEWS.QUESTIONS} label={t("byQuestion")} />
          </SegmentedControl>
        </div>
        {view === VIEWS.PLAYERS ? (
          <ol className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
            {report.players.map((player) => (
              <li
                key={player.id}
                className="grid min-w-0 grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-3 md:flex md:gap-x-4"
              >
                <span className="w-8 shrink-0 text-center font-semibold tabular-nums">
                  <span className="sr-only">{t("rank")} </span>
                  {player.rank}
                </span>
                <span className="min-w-0 truncate font-medium md:w-48 md:shrink-0">{player.name}</span>
                <span className="col-span-3 flex min-w-0 flex-wrap gap-1 md:flex-1">
                  {player.answers.map((state, position) => {
                    const look = OUTCOME_LOOK[state];
                    return (
                      <span
                        key={position}
                        className={cn("flex size-6 items-center justify-center rounded-control", look.tile)}
                      >
                        <Icon icon={look.icon} size="xsm" />
                        <span className="sr-only">{tStates(state)}</span>
                      </span>
                    );
                  })}
                </span>
                <span className="hidden w-14 shrink-0 text-right text-sm text-fg-muted tabular-nums md:block">
                  {t("rightOf", { right: player.right, total: player.answers.length })}
                </span>
                <span className="col-start-3 row-start-1 text-right font-semibold tabular-nums md:w-16 md:shrink-0">
                  {formatNumber(player.points, locale)}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <ol className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
            {report.questions.map((question) => {
              const share = rightShare(question);
              return (
                <li key={question.position} className="min-w-0 space-y-2 px-4 py-3">
                  <div className="flex items-start gap-3">
                    <span className="w-6 shrink-0 text-center font-semibold tabular-nums">
                      {question.position + 1}
                    </span>
                    <span className="min-w-0 flex-1 break-words">
                      <MathText text={question.prompt} />
                    </span>
                    {share === lowest && share < 1 ? <Badge variant="warning" label={t("hardest")} /> : null}
                    <span className="shrink-0 font-semibold tabular-nums">
                      {formatNumber(share, locale, PERCENT_FORMAT)}
                    </span>
                  </div>
                  <div
                    aria-hidden="true"
                    className="ml-9 flex h-2 overflow-hidden rounded-control bg-surface-sunken"
                  >
                    <span className="bg-success" style={{ width: `${share * SHARE_MAX}%` }} />
                    <span
                      className="bg-danger"
                      style={{ width: `${(question.wrong / Math.max(1, room.playerCount)) * SHARE_MAX}%` }}
                    />
                  </div>
                  <p className="ml-9 text-xs text-fg-muted">
                    {t("rightShort", { count: question.right })} ·{" "}
                    {t("wrongShort", { count: question.wrong })} ·{" "}
                    {t("noneShort", { count: question.unanswered })}
                  </p>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
