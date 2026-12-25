"use client";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { LIVE_PHASES as P } from "@/entities/liveChallenge/liveChallenge.constants";
import type { LivePhase } from "@/entities/liveChallenge/liveChallenge.constants";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { LIST_PAGE_SIZES } from "@/features/learning/shared/lists/lists.constants";
import type { Locale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { formatDateTime, formatNumber } from "@/shared/lib/format";
import { Gamepad2 } from "@/ui/icons/lucide";

export type StudentChallenge = {
  id: string;
  examTitle: string;
  teacherName: string;
  createdAt: string;
  phase: LivePhase;
  mine: { rank: number | null; points: number } | null;
};

/** The open room first and loud, then the games this student took part in. Nothing when there is neither. */
export function StudentChallenges({ challenges }: { challenges: readonly StudentChallenge[] }) {
  const t = useTranslations("liveChallenge"),
    locale = useLocale() as Locale;
  const open = challenges.find((item) => item.phase !== P.FINISHED);
  const played = challenges.filter((item) => item.phase === P.FINISHED && item.mine);
  if (!open && !played.length) return null;
  return (
    <section className="min-w-0 space-y-3" aria-labelledby="live-challenges">
      <h2 id="live-challenges" className="text-lg font-semibold">
        {t("classTitle")}
      </h2>
      {open ? (
        <div className="flex min-w-0 flex-wrap items-center gap-4 rounded-card bg-tint-amber p-5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-surface text-warning">
            <Icon icon={Gamepad2} size="md" />
          </span>
          <span className="min-w-0 flex-1 basis-48">
            <span className="block font-semibold break-words">
              {open.phase === P.LOBBY ? t("studentOpen", { teacher: open.teacherName }) : t("studentPlaying")}
            </span>
            <span className="block text-sm break-words">{open.examTitle}</span>
          </span>
          <Button variant="primary" label={t("enter")} href={LEARNING_ROUTES.liveChallenge(open.id)} />
        </div>
      ) : null}
      {played.length ? (
        <PagedList items={played} pageSize={LIST_PAGE_SIZES.ROWS}>
          {(page) => (
            <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
              {page.map((item) => (
                <li key={item.id}>
                  <Link
                    href={LEARNING_ROUTES.liveChallenge(item.id)}
                    className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 hover:bg-surface-hover"
                  >
                    <span className="min-w-0">
                      <span className="block font-medium break-words">{item.examTitle}</span>
                      <span className="block text-xs text-fg-muted">
                        {formatDateTime(item.createdAt, locale)}
                      </span>
                    </span>
                    {item.mine ? (
                      <span className="text-sm font-semibold tabular-nums">
                        {item.mine.rank === null
                          ? t("board.points", { points: formatNumber(item.mine.points, locale) })
                          : t("myPlace", {
                              rank: item.mine.rank,
                              points: formatNumber(item.mine.points, locale),
                            })}
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </PagedList>
      ) : null}
    </section>
  );
}
